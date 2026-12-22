import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { fireEvent } from './actions';
import { EDITOR_TAG } from './const';
import { entityIdList, mergeEntityList } from './helpers';
import { localize } from './localize/localize';
import type { EntityConfigLike, HomeAssistant, RoomCardConfig } from './types';

type Schema = Record<string, unknown>;

const LIST_KEYS = ['entities', 'alerts', 'sensors'] as const;
type ListKey = (typeof LIST_KEYS)[number];

export function buildSchema(hass?: HomeAssistant): Schema[] {
  const t = (key: string): string => localize(hass, `editor.${key}`);
  return [
    { name: 'area', selector: { area: {} } },
    {
      type: 'grid',
      name: '',
      schema: [
        { name: 'name', selector: { text: {} } },
        { name: 'icon', selector: { icon: {} } },
      ],
    },
    {
      type: 'expandable',
      name: '',
      flatten: true,
      title: t('section_sensors'),
      icon: 'mdi:thermometer',
      schema: [
        {
          name: 'temperature_sensor',
          selector: { entity: { filter: { domain: 'sensor', device_class: 'temperature' } } },
        },
        {
          name: 'humidity_sensor',
          selector: { entity: { filter: { domain: 'sensor', device_class: 'humidity' } } },
        },
        {
          name: 'sensors',
          selector: { entity: { multiple: true, reorder: true, filter: { domain: 'sensor' } } },
        },
      ],
    },
    {
      type: 'expandable',
      name: '',
      flatten: true,
      title: t('section_entities'),
      icon: 'mdi:lightbulb-group',
      schema: [
        { name: 'auto_entities', selector: { boolean: {} } },
        { name: 'entities', selector: { entity: { multiple: true, reorder: true } } },
        {
          name: 'alerts',
          selector: {
            entity: { multiple: true, reorder: true, filter: { domain: 'binary_sensor' } },
          },
        },
      ],
    },
    {
      type: 'expandable',
      name: '',
      flatten: true,
      title: t('section_appearance'),
      icon: 'mdi:palette',
      schema: [
        { name: 'color', selector: { ui_color: { default_color: 'amber' } } },
        { name: 'highlight_active', selector: { boolean: {} } },
      ],
    },
    {
      type: 'expandable',
      name: '',
      flatten: true,
      title: t('section_interactions'),
      icon: 'mdi:gesture-tap',
      schema: [
        { name: 'tap_action', selector: { ui_action: {} } },
        { name: 'hold_action', selector: { ui_action: {} } },
        { name: 'double_tap_action', selector: { ui_action: {} } },
      ],
    },
  ];
}

/** Config shown in the form: entity lists flattened to ids, defaults filled in. */
export function toFormData(config: RoomCardConfig): Record<string, unknown> {
  return {
    auto_entities: true,
    highlight_active: true,
    ...config,
    entities: entityIdList(config.entities),
    alerts: entityIdList(config.alerts),
    sensors: entityIdList(config.sensors),
  };
}

const DEFAULTS: Record<string, unknown> = {
  auto_entities: true,
  highlight_active: true,
};

/** Applies form output to the previous config, keeping per-entity YAML options. */
export function fromFormData(
  previous: RoomCardConfig,
  value: Record<string, unknown>,
): RoomCardConfig {
  const next: Record<string, unknown> = { ...value, type: previous.type };
  for (const key of LIST_KEYS) {
    next[key] = mergeEntityList(
      previous[key as ListKey] as EntityConfigLike[] | undefined,
      value[key] as string[] | undefined,
    );
  }
  for (const [key, val] of Object.entries(next)) {
    if (val === undefined || val === '' || DEFAULTS[key] === val) delete next[key];
  }
  return next as unknown as RoomCardConfig;
}

@customElement(EDITOR_TAG)
export class RoomCardProEditor extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;

  @state() private _config?: RoomCardConfig;

  public setConfig(config: RoomCardConfig): void {
    this._config = config;
  }

  public override connectedCallback(): void {
    super.connectedCallback();
    void loadHaForm();
  }

  protected override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this._config) return nothing;
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${toFormData(this._config)}
        .schema=${buildSchema(this.hass)}
        .computeLabel=${this._computeLabel}
        .computeHelper=${this._computeHelper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  private _computeLabel = (schema: { name: string }): string =>
    localize(this.hass, `editor.${schema.name}`);

  private _computeHelper = (schema: { name: string }): string | undefined => {
    const key = `editor.helper.${schema.name}`;
    const text = localize(this.hass, key);
    return text === key ? undefined : text;
  };

  private _valueChanged(ev: CustomEvent<{ value: Record<string, unknown> }>): void {
    ev.stopPropagation();
    if (!this._config) return;
    const config = fromFormData(this._config, ev.detail.value);
    this._config = config;
    fireEvent(this, 'config-changed', { config });
  }

  static styles = css`
    :host {
      display: block;
    }
  `;
}

/** ha-form is lazy-loaded by Home Assistant; load it via a built-in card editor. */
export async function loadHaForm(): Promise<void> {
  if (customElements.get('ha-form')) return;
  type CardCtor = { getConfigElement?: () => Promise<unknown> };
  type Helpers = { createCardElement: (c: object) => Promise<{ constructor: CardCtor }> };
  const loader = (window as unknown as { loadCardHelpers?: () => Promise<Helpers> })
    .loadCardHelpers;
  if (!loader) return;
  const helpers = await loader();
  const card = await helpers.createCardElement({ type: 'entities', entities: [] });
  await card.constructor.getConfigElement?.();
}

declare global {
  interface HTMLElementTagNameMap {
    'room-card-pro-editor': RoomCardProEditor;
  }
}
