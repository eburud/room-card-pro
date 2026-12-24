import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { styleMap } from 'lit/directives/style-map.js';
import { GestureHandler, hasAction, runAction, toggleGroup, type ActionTarget } from './actions';
import { CARD_TAG, CARD_VERSION, EDITOR_TAG } from './const';
import './editor';
import {
  alertRingPosition,
  alertLook,
  computeDomain,
  entityName,
  formatState,
  groupCount,
  hasRelevantChange,
  alertHighlighted,
  buttonHighlighted,
  isActive,
  isUnavailable,
  lockColor,
  memberIds,
  resolveColor,
  shownMember,
  visibleAlerts,
  visibleButtons,
  resolveRoom,
  trackedEntityIds,
  validateConfig,
  sensorIcon,
  sensorTitle,
  sensorValue,
  visibleSensors,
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
  private _gestures = new Map<string, { handler: GestureHandler; ref: { target: ActionTarget } }>();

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
    this._gestures.forEach((g) => {
      g.handler.dispose();
    });
    this._gestures.clear();
  }

  protected override shouldUpdate(changed: PropertyValues<this>): boolean {
    if (!this._config || !this.hass) return false;
    if (changed.has('_config' as keyof RoomCardPro) || !this._room) return true;
    if (!changed.has('hass')) return true;
    const oldHass = changed.get('hass');
    return hasRelevantChange(oldHass, this.hass, trackedEntityIds(this._room));
  }

  protected override willUpdate(): void {
    // shouldUpdate only lets an update through with a config and hass.
    /* v8 ignore next */
    if (this._config && this.hass) this._room = resolveRoom(this.hass, this._config);
  }

  /** Returns a stable gesture handler; the target is refreshed on every render. */
  private _gesture(key: string, target: ActionTarget): GestureHandler {
    const existing = this._gestures.get(key);
    if (existing) {
      existing.ref.target = target;
      return existing.handler;
    }
    const ref = { target };
    const handler = new GestureHandler(
      (action) => {
        const { group } = ref.target;
        if (group && this.hass && ref.target[`${action}_action`]?.action === 'toggle') {
          const anyOn = group.some((id) => isActive(this.hass?.states[id]));
          toggleGroup(this.hass, group, anyOn);
          return;
        }
        runAction(this, ref.target, action);
      },
      () => ({
        hasHold: hasAction(ref.target.hold_action),
        hasDoubleTap: hasAction(ref.target.double_tap_action),
      }),
    );
    this._gestures.set(key, { handler, ref });
    return handler;
  }

  protected override render(): TemplateResult | typeof nothing {
    const config = this._config;
    const room = this._room;
    const hass = this.hass;
    // Narrows the types; shouldUpdate and willUpdate guarantee all three.
    /* v8 ignore next */
    if (!config || !room || !hass) return nothing;

    const anyActive = room.entities.some((e) =>
      buttonHighlighted(e, shownMember(hass, e, 'button')),
    );
    const highlight = (config.highlight_active ?? true) && anyActive;
    const accent = resolveColor(config.color);
    const missingArea =
      config.area && hass.areas && !hass.areas[config.area] ? config.area : undefined;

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
            <div class="status">${this._renderAlerts(hass, room)}</div>
          </div>
          <div class="title">
            <div class="name">${room.name}</div>
            <div class="secondary">${this._renderSensors(hass, room)}</div>
            ${
              missingArea
                ? html`<div class="warning">
                    ${localize(hass, 'card.no_area', { area: missingArea })}
                  </div>`
                : nothing
            }
          </div>
          <div class="buttons">
            ${visibleButtons(hass, room.entities).map((e) => this._renderButton(hass, e))}
          </div>
        </div>
      </ha-card>
    `;
  }

  /**
   * Up to five sensors that flow like text: as many as fit on the first line,
   * the rest on the second ("21.5 °C | 45 % | 612 ppm" / "230 lx | 18 dB").
   * Each sensor carries its own separator; the one that starts a line is
   * clipped by the styles. A sensor with an icon has a gap instead of the
   * separator, since the icon already sets it apart.
   */
  private _renderSensors(hass: HomeAssistant, room: ResolvedRoom): TemplateResult {
    return html`<div class="sensors">
      ${visibleSensors(hass, room).map((item) => {
        const value = sensorValue(hass, item);
        const name = sensorTitle(hass, item);
        const icon = sensorIcon(room, item.id);
        // The first sensor that exists, when the one whose options apply does not.
        const stateObj =
          hass.states[item.id] ??
          /* v8 ignore next -- a visible item always has ids */
          hass.states[item.ids[0] ?? ''];
        return html`<span
          class=${classMap({
            sensor: true,
            'with-icon': icon !== undefined,
            unavailable: value === undefined,
          })}
          title=${value === undefined ? `${name}: ${localize(hass, 'card.unavailable')}` : name}
          >${
            icon === undefined
              ? nothing
              : icon
                ? html`<ha-icon class="sensor-icon" .icon=${icon}></ha-icon>`
                : html`<ha-state-icon
                    class="sensor-icon"
                    .hass=${hass}
                    .stateObj=${stateObj}
                  ></ha-state-icon>`
          }<span class="sensor-value">${value ?? '—'}</span></span
        >`;
      })}
    </div>`;
  }

  /**
   * Alerts as badges on a ring around the room icon, from the left: those
   * shown only while on or only while off first, then those shown always. Active ones are
   * highlighted, the rest dimmed.
   */
  private _renderAlerts(hass: HomeAssistant, room: ResolvedRoom): TemplateResult[] {
    const alerts = visibleAlerts(hass, room.alerts);
    return alerts.map((conf, i) => this._renderAlert(hass, conf, alertRingPosition(i)));
  }

  private _renderAlert(
    hass: HomeAssistant,
    conf: EntityConfig,
    pos: { x: number; y: number },
  ): TemplateResult {
    const stateObj = shownMember(hass, conf, 'alert');
    const target: ActionTarget = {
      ...conf,
      tap_action: conf.tap_action ?? { action: 'more-info' },
    };
    const g = this._gesture(`alert:${memberIds(conf).join(',')}`, target);
    const name = entityName(hass, conf);
    const active = alertHighlighted(conf, stateObj);
    const unavailable = isUnavailable(stateObj);
    const count = conf.group ? ` (${countText(hass, conf, 'alert')})` : '';
    const label = active
      ? `${localize(hass, 'card.alert')}: ${name}${count}`
      : `${name}: ${!stateObj || unavailable ? localize(hass, 'card.unavailable') : formatState(hass, stateObj)}`;
    const look = active ? alertLook(conf, stateObj) : undefined;
    const icon = look?.icon ?? conf.icon;
    return html`<button
      class=${classMap({
        alert: true,
        active,
        unavailable,
        colored: look?.color !== undefined,
        pulse: look?.pulse === true,
      })}
      style=${styleMap({
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        '--rcp-active-color': look?.color,
      })}
      title=${label}
      aria-label=${label}
      @pointerdown=${(ev: Event) => {
        ev.stopPropagation();
        g.pointerDown();
      }}
      @pointerleave=${g.pointerCancel}
      @pointercancel=${g.pointerCancel}
      @click=${g.click}
    >
      ${
        icon
          ? html`<ha-icon .icon=${icon}></ha-icon>`
          : html`<ha-state-icon .hass=${hass} .stateObj=${stateObj}></ha-state-icon>`
      }
    </button>`;
  }

  private _renderButton(hass: HomeAssistant, raw: EntityConfig): TemplateResult {
    const stateObj = shownMember(hass, raw, 'button');
    if (!stateObj) {
      const msg = localize(hass, 'card.entity_not_found', { entity: raw.entity });
      return html`<div class="button missing" role="img" title=${msg} aria-label=${msg}>
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
      </div>`;
    }
    const conf = withDefaultActions(raw);
    const unavailable = isUnavailable(stateObj);
    const active = memberIds(conf).some((id) => isActive(hass.states[id]));
    const highlighted = buttonHighlighted(conf, stateObj);
    const name = entityName(hass, conf);
    const count = conf.group ? ` (${countText(hass, conf, 'button')})` : '';
    const stateText =
      (unavailable ? localize(hass, 'card.unavailable') : formatState(hass, stateObj)) + count;
    const domain = computeDomain(stateObj.entity_id);
    const g = this._gesture(`button:${memberIds(conf).join(',')}`, conf);

    return html`<button
      class=${classMap({ button: true, on: highlighted, unavailable })}
      style=${styleMap({
        '--rcp-button-on':
          resolveColor(conf.color) ??
          (domain === 'lock'
            ? lockColor(stateObj.state)
            : `var(--state-${domain}-active-color, var(--rcp-accent))`),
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

/** "1 of 3": how many of a group's members are highlighted. */
function countText(hass: HomeAssistant, conf: EntityConfig, kind: 'alert' | 'button'): string {
  return localize(hass, 'card.group_count', groupCount(hass, conf, kind));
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
