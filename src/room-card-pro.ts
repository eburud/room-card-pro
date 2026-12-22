import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { styleMap } from 'lit/directives/style-map.js';
import { GestureHandler, hasAction, runAction, type ActionTarget } from './actions';
import { CARD_TAG, CARD_VERSION, DANGER_DEVICE_CLASSES, EDITOR_TAG } from './const';
import './editor';
import {
  alertRingPositions,
  chunk,
  computeDomain,
  deviceClass,
  entityName,
  formatState,
  hasRelevantChange,
  isActive,
  isUnavailable,
  resolveColor,
  resolveRoom,
  trackedEntityIds,
  validateConfig,
  visibleSensorIds,
  withDefaultActions,
} from './helpers';
import { localize } from './localize/localize';
import { cardStyles } from './styles';
import type { EntityConfig, HomeAssistant, ResolvedRoom, RoomCardConfig } from './types';

interface CustomCardEntry {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
  documentationURL?: string;
}

declare global {
  interface Window {
    customCards?: CustomCardEntry[];
  }
  interface HTMLElementTagNameMap {
    'room-card-pro': RoomCardPro;
  }
}

@customElement(CARD_TAG)
export class RoomCardPro extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;

  @state() private _config?: RoomCardConfig;

  private _room?: ResolvedRoom;
  private _gestures = new Map<string, GestureHandler>();
  private _targets = new Map<string, ActionTarget>();

  static styles = cardStyles;

  public static getConfigElement(): HTMLElement {
    return document.createElement(EDITOR_TAG);
  }

  public static getStubConfig(hass?: HomeAssistant): Partial<RoomCardConfig> {
    const area = Object.values(hass?.areas ?? {})[0];
    return area ? { area: area.area_id } : { name: 'Living room' };
  }

  public setConfig(config: RoomCardConfig): void {
    this._config = { ...validateConfig(config) };
  }

  public getCardSize(): number {
    return 3;
  }

  public getGridOptions(): {
    columns: number;
    rows: number;
    min_columns: number;
    min_rows: number;
  } {
    return { columns: 6, rows: 3, min_columns: 4, min_rows: 3 };
  }

  public override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._gestures.forEach((g) => g.dispose());
    this._gestures.clear();
    this._targets.clear();
  }

  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    if (!this._config || !this.hass) return false;
    if (changed.has('_config' as keyof RoomCardPro) || !this._room) return true;
    if (!changed.has('hass')) return true;
    const oldHass = changed.get('hass') as HomeAssistant | undefined;
    return hasRelevantChange(oldHass, this.hass, trackedEntityIds(this._room));
  }

  protected override willUpdate(): void {
    if (this._config && this.hass) this._room = resolveRoom(this.hass, this._config);
  }

  /** Returns a stable gesture handler; the target is refreshed on every render. */
  private _gesture(key: string, target: ActionTarget): GestureHandler {
    this._targets.set(key, target);
    let handler = this._gestures.get(key);
    if (!handler) {
      const current = (): ActionTarget => this._targets.get(key) ?? {};
      handler = new GestureHandler(
        (action) => runAction(this, current(), action),
        () => ({
          hasHold: hasAction(current().hold_action),
          hasDoubleTap: hasAction(current().double_tap_action),
        }),
      );
      this._gestures.set(key, handler);
    }
    return handler;
  }

  protected override render(): TemplateResult | typeof nothing {
    const config = this._config;
    const room = this._room;
    const hass = this.hass;
    if (!config || !room || !hass) return nothing;

    const anyActive = room.entities.some((e) => isActive(hass.states[e.entity]));
    const highlight = (config.highlight_active ?? true) && anyActive;
    const accent = resolveColor(config.color);
    const areaMissing = !!config.area && !!hass.areas && !hass.areas[config.area];

    const cardTarget: ActionTarget = {
      tap_action: config.tap_action,
      hold_action: config.hold_action,
      double_tap_action: config.double_tap_action,
    };
    const interactive =
      hasAction(config.tap_action) ||
      hasAction(config.hold_action) ||
      hasAction(config.double_tap_action);
    const g = interactive ? this._gesture('__card__', cardTarget) : undefined;

    return html`
      <ha-card
        class=${classMap({ active: highlight })}
        style=${styleMap(accent ? { '--rcp-accent': accent } : {})}
      >
        <div
          class=${classMap({ container: true, interactive })}
          role=${interactive ? 'button' : nothing}
          tabindex=${interactive ? '0' : nothing}
          aria-label=${room.name}
          @pointerdown=${g?.pointerDown}
          @pointerleave=${g?.pointerCancel}
          @pointercancel=${g?.pointerCancel}
          @click=${g?.click}
          @keydown=${g?.keyDown}
        >
          <div class="bubble">
            <ha-icon class="room-icon" .icon=${room.icon}></ha-icon>
            <div class="status">${this._renderAlerts(room)}</div>
          </div>
          <div class="title">
            <div class="name">${room.name}</div>
            <div class="secondary">${this._renderSensors(room)}</div>
            ${
              areaMissing
                ? html`<div class="warning">
                    ${localize(hass, 'card.no_area', { area: config.area ?? '' })}
                  </div>`
                : nothing
            }
          </div>
          <div class="buttons">${room.entities.map((e) => this._renderButton(e))}</div>
        </div>
      </ha-card>
    `;
  }

  /** Up to four sensors, two per line: "21.5 °C | 45 %" / "612 ppm | 230 lx". */
  private _renderSensors(room: ResolvedRoom): TemplateResult[] {
    const hass = this.hass!;
    return chunk(visibleSensorIds(hass, room), 2).map(
      (line) =>
        html`<div class="sensor-line">
          ${line.map((id, i) => {
            const stateObj = hass.states[id];
            const unavailable = isUnavailable(stateObj);
            const name = entityName(hass, { entity: id });
            return html`${i ? html`<span class="sep">|</span>` : nothing}<span
                class=${classMap({ sensor: true, unavailable })}
                title=${unavailable ? `${name}: ${localize(hass, 'card.unavailable')}` : name}
                >${unavailable ? '—' : formatState(hass, stateObj)}</span
              >`;
          })}
        </div>`,
    );
  }

  /** Active alerts as badges on a ring around the room icon, at most six. */
  private _renderAlerts(room: ResolvedRoom): TemplateResult[] {
    const hass = this.hass!;
    const active = room.alerts.filter((a) => hass.states[a.entity]?.state === 'on');
    const positions = alertRingPositions(active.length);
    return positions.map((pos, i) => this._renderAlert(active[i], pos));
  }

  private _renderAlert(conf: EntityConfig, pos: { x: number; y: number }): TemplateResult {
    const hass = this.hass!;
    const stateObj = hass.states[conf.entity];
    const target: ActionTarget = {
      ...conf,
      tap_action: conf.tap_action ?? { action: 'more-info' },
    };
    const g = this._gesture(`alert:${conf.entity}`, target);
    const label = `${localize(hass, 'card.alert')}: ${entityName(hass, conf)}`;
    const danger = DANGER_DEVICE_CLASSES.includes(deviceClass(stateObj) ?? '');
    return html`<button
      class=${classMap({ alert: true, danger })}
      style=${styleMap({ left: `${pos.x}%`, top: `${pos.y}%` })}
      title=${label}
      aria-label=${label}
      @pointerdown=${stop}
      @click=${g.click}
    >
      ${
        conf.icon
          ? html`<ha-icon .icon=${conf.icon}></ha-icon>`
          : html`<ha-state-icon .hass=${hass} .stateObj=${stateObj}></ha-state-icon>`
      }
    </button>`;
  }

  private _renderButton(raw: EntityConfig): TemplateResult {
    const hass = this.hass!;
    const stateObj = hass.states[raw.entity];
    if (!stateObj) {
      const msg = localize(hass, 'card.entity_not_found', { entity: raw.entity });
      return html`<div class="button missing" role="img" title=${msg} aria-label=${msg}>
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
      </div>`;
    }
    const conf = withDefaultActions(raw);
    const unavailable = isUnavailable(stateObj);
    const active = isActive(stateObj);
    const name = entityName(hass, conf);
    const stateText = unavailable
      ? localize(hass, 'card.unavailable')
      : formatState(hass, stateObj);
    const domain = computeDomain(conf.entity);
    const g = this._gesture(`button:${conf.entity}`, conf);

    return html`<button
      class=${classMap({ button: true, on: active, unavailable })}
      style=${styleMap({
        '--rcp-button-on': `var(--state-${domain}-active-color, var(--rcp-accent))`,
      })}
      title="${name}: ${stateText}"
      aria-label="${name}: ${stateText}"
      aria-pressed=${unavailable ? nothing : String(active)}
      @pointerdown=${(ev: Event) => {
        ev.stopPropagation();
        g.pointerDown();
      }}
      @pointerleave=${g.pointerCancel}
      @pointercancel=${g.pointerCancel}
      @click=${g.click}
    >
      ${
        conf.icon
          ? html`<ha-icon .icon=${conf.icon}></ha-icon>`
          : html`<ha-state-icon .hass=${hass} .stateObj=${stateObj}></ha-state-icon>`
      }
    </button>`;
  }
}

/** Keeps a press on a button from starting the card's own hold timer. */
function stop(ev: Event): void {
  ev.stopPropagation();
}

window.customCards = window.customCards ?? [];
if (!window.customCards.some((c) => c.type === CARD_TAG)) {
  window.customCards.push({
    type: CARD_TAG,
    name: 'Room Card Pro',
    description: 'Climate, devices and alerts for one room at a glance.',
    preview: true,
    documentationURL: 'https://github.com/eburud/room-card-pro',
  });
}

console.info(
  `%c ROOM-CARD-PRO %c ${CARD_VERSION} `,
  'color: white; background: #ff9800; font-weight: 700;',
  'color: #ff9800; background: white; font-weight: 700;',
);
