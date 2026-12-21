import { LitElement, html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { styleMap } from 'lit/directives/style-map.js';
import { GestureHandler, hasAction, runAction, type ActionTarget } from './actions';
import { CARD_TAG, CARD_VERSION, EDITOR_TAG } from './const';
import './editor';
import {
  entityName,
  formatState,
  hasRelevantChange,
  isActive,
  isUnavailable,
  resolveColor,
  resolveRoom,
  trackedEntityIds,
  validateConfig,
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

  public getGridOptions(): { columns: number; min_columns: number } {
    return { columns: 6, min_columns: 4 };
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
    const activeCount = room.entities.filter((e) => isActive(hass.states[e.entity])).length;
    const highlight = (config.highlight_active ?? true) && anyActive;
    const accent = resolveColor(config.color);
    const areaMissing = !!config.area && !!hass.areas && !hass.areas[config.area];

    const cardTarget: ActionTarget = {
      tap_action: config.tap_action,
      hold_action: config.hold_action,
      double_tap_action: config.double_tap_action,
    };
    const headerInteractive =
      hasAction(config.tap_action) ||
      hasAction(config.hold_action) ||
      hasAction(config.double_tap_action);
    const g = headerInteractive ? this._gesture('__card__', cardTarget) : undefined;

    return html`
      <ha-card
        class=${classMap({ active: highlight })}
        style=${styleMap(accent ? { '--rcp-accent': accent } : {})}
      >
        <div
          class=${classMap({ header: true, interactive: headerInteractive })}
          role=${headerInteractive ? 'button' : nothing}
          tabindex=${headerInteractive ? '0' : nothing}
          aria-label=${room.name}
          @pointerdown=${g?.pointerDown}
          @pointerleave=${g?.pointerCancel}
          @pointercancel=${g?.pointerCancel}
          @click=${g?.click}
          @keydown=${g?.keyDown}
        >
          <div class="room-icon"><ha-icon .icon=${room.icon}></ha-icon></div>
          <div class="info">
            <div class="name">${room.name}</div>
            <div class="secondary">
              ${this._renderClimate(room)}
              ${
                activeCount
                  ? html`<span class="count"
                      >${localize(hass, 'card.active_count', { count: activeCount })}</span
                    >`
                  : nothing
              }
            </div>
          </div>
          <div class="alerts">${room.alerts.map((a) => this._renderAlert(a))}</div>
        </div>
        ${
          areaMissing
            ? html`<div class="warning">
                ${localize(hass, 'card.no_area', { area: config.area ?? '' })}
              </div>`
            : nothing
        }
        ${
          room.entities.length
            ? html`<div class="chips">${room.entities.map((e) => this._renderChip(e))}</div>`
            : nothing
        }
      </ha-card>
    `;
  }

  private _renderClimate(room: ResolvedRoom): TemplateResult[] {
    const hass = this.hass!;
    const items: { entity: string; icon?: string }[] = [];
    if (room.temperature) items.push({ entity: room.temperature, icon: 'mdi:thermometer' });
    if (room.humidity) items.push({ entity: room.humidity, icon: 'mdi:water-percent' });
    room.sensors.forEach((s) => items.push(s));

    return items.map(({ entity, icon }) => {
      const stateObj = hass.states[entity];
      if (!stateObj) return html``;
      const unavailable = isUnavailable(stateObj);
      return html`<span
        class=${classMap({ sensor: true, unavailable })}
        title=${entityName(hass, { entity })}
      >
        ${
          icon
            ? html`<ha-icon .icon=${icon}></ha-icon>`
            : html`<ha-state-icon .hass=${hass} .stateObj=${stateObj}></ha-state-icon>`
        }
        ${unavailable ? localize(hass, 'card.unavailable') : formatState(hass, stateObj)}
      </span>`;
    });
  }

  private _renderAlert(conf: EntityConfig): TemplateResult | typeof nothing {
    const hass = this.hass!;
    const stateObj = hass.states[conf.entity];
    if (!stateObj || stateObj.state !== 'on') return nothing;
    const target: ActionTarget = {
      ...conf,
      tap_action: conf.tap_action ?? { action: 'more-info' },
    };
    const g = this._gesture(`alert:${conf.entity}`, target);
    const label = `${localize(hass, 'card.alert')}: ${entityName(hass, conf)}`;
    return html`<button class="alert" title=${label} aria-label=${label} @click=${g.click}>
      ${
        conf.icon
          ? html`<ha-icon .icon=${conf.icon}></ha-icon>`
          : html`<ha-state-icon .hass=${hass} .stateObj=${stateObj}></ha-state-icon>`
      }
    </button>`;
  }

  private _renderChip(raw: EntityConfig): TemplateResult {
    const hass = this.hass!;
    const config = this._config!;
    const stateObj = hass.states[raw.entity];
    if (!stateObj) {
      const msg = localize(hass, 'card.entity_not_found', { entity: raw.entity });
      return html`<div class="chip missing" title=${msg} aria-label=${msg}>
        <ha-icon icon="mdi:alert-circle-outline"></ha-icon>
        <span class="chip-name">${raw.entity}</span>
      </div>`;
    }
    const conf = withDefaultActions(raw);
    const unavailable = isUnavailable(stateObj);
    const active = isActive(stateObj);
    const name = entityName(hass, conf);
    const stateText = unavailable
      ? localize(hass, 'card.unavailable')
      : formatState(hass, stateObj);
    const showName = config.show_entity_names ?? true;
    const showState = conf.show_state ?? config.show_entity_states ?? false;
    const g = this._gesture(`chip:${conf.entity}`, conf);

    return html`<button
      class=${classMap({ chip: true, on: active, unavailable })}
      title="${name}: ${stateText}"
      aria-label="${name}: ${stateText}"
      aria-pressed=${unavailable ? nothing : String(active)}
      @pointerdown=${g.pointerDown}
      @pointerleave=${g.pointerCancel}
      @pointercancel=${g.pointerCancel}
      @click=${g.click}
    >
      ${
        conf.icon
          ? html`<ha-icon .icon=${conf.icon}></ha-icon>`
          : html`<ha-state-icon .hass=${hass} .stateObj=${stateObj}></ha-state-icon>`
      }
      ${showName ? html`<span class="chip-name">${name}</span>` : nothing}
      ${showState ? html`<span class="chip-state">${stateText}</span>` : nothing}
    </button>`;
  }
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
