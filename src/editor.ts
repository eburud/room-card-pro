import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { fireEvent } from './actions';
import { EDITOR_TAG, SHOW_OPTIONS } from './const';
import {
  AUTO_KEYS,
  autoEnabled,
  entityIdList,
  isToggleable,
  memberIds,
  mergeEntityList,
  normalizeEntity,
} from './helpers';
import { localize } from './localize/localize';
import type { EntityConfig, EntityConfigLike, HomeAssistant, RoomCardConfig } from './types';

type Schema = Record<string, unknown>;

const LIST_KEYS = ['entities', 'alerts', 'sensors'] as const;

/** Form key of a button's settings section, keyed by entity so it follows reordering. */
export const BUTTON_PREFIX = 'button__';
const BUTTON_KEYS: readonly (keyof EntityConfig)[] = [
  'name',
  'icon',
  'color',
  'show',
  'invert',
  'tap_action',
  'hold_action',
  'double_tap_action',
];

/** Form key of an alert's settings section. */
export const ALERT_PREFIX = 'alert__';
const ALERT_KEYS: readonly (keyof EntityConfig)[] = [
  'name',
  'icon',
  'severity',
  'show',
  'invert',
  'tap_action',
];

/** Per-item sections: the list they belong to, their form prefix and fields. */
const ITEM_SECTIONS = [
  { list: 'entities', prefix: BUTTON_PREFIX, keys: BUTTON_KEYS },
  { list: 'alerts', prefix: ALERT_PREFIX, keys: ALERT_KEYS },
] as const;

/** The "Show" dropdown of an alert or button section. */
function showSchema(hass: HomeAssistant | undefined): Schema {
  return {
    name: 'show',
    selector: {
      select: {
        mode: 'dropdown',
        options: SHOW_OPTIONS.map((value) => ({
          value,
          label: localize(hass, `editor.show_${value}`),
        })),
      },
    },
  };
}

/** Domains an alert can be. */
const ALERT_DOMAINS = ['binary_sensor', 'lock'];

/**
 * The "Group with" picker: more entities shown together with this one. The
 * item's own entity is left out, since it is always the first member.
 */
function groupSchema(id: string, domains?: string[]): Schema {
  return {
    name: 'group',
    selector: {
      entity: {
        multiple: true,
        exclude_entities: [id],
        ...(domains ? { filter: { domain: domains } } : {}),
      },
    },
  };
}

/** A section's name: the item's entity, and how many entities a group has. */
function sectionName(hass: HomeAssistant | undefined, conf: EntityConfig): string {
  const name = hass?.states[conf.entity]?.attributes.friendly_name ?? conf.entity;
  const count = memberIds(conf).length;
  return count > 1
    ? `${conf.name ?? name} (${localize(hass, 'editor.group_count', { count })})`
    : name;
}

/** A collapsible section with one alert's own settings. */
function alertSchema(hass: HomeAssistant | undefined, conf: EntityConfig, index: number): Schema {
  const id = conf.entity;
  const name = sectionName(hass, conf);
  const t = (key: string): string => localize(hass, `editor.${key}`);
  return {
    type: 'expandable',
    name: `${ALERT_PREFIX}${id}`,
    title: localize(hass, 'editor.alert_title', { n: index + 1, name }),
    icon: 'mdi:alert-circle-outline',
    schema: [
      groupSchema(id, ALERT_DOMAINS),
      {
        name: 'severity',
        selector: {
          select: {
            mode: 'dropdown',
            options: ['auto', 'error', 'warning', 'info', 'none'].map((value) => ({
              value,
              label: t(`severity_${value}`),
            })),
          },
        },
      },
      showSchema(hass),
      { name: 'invert', selector: { boolean: {} } },
      {
        type: 'grid',
        name: '',
        schema: [
          { name: 'name', selector: { text: {} } },
          { name: 'icon', selector: { icon: {} } },
        ],
      },
      { name: 'tap_action', selector: { ui_action: { default_action: 'more-info' } } },
    ],
  };
}

/** A collapsible section with one device button's own settings. */
function buttonSchema(hass: HomeAssistant | undefined, conf: EntityConfig, index: number): Schema {
  const id = conf.entity;
  const name = sectionName(hass, conf);
  return {
    type: 'expandable',
    name: `${BUTTON_PREFIX}${id}`,
    title: localize(hass, 'editor.button_title', { n: index + 1, name }),
    icon: 'mdi:gesture-tap-button',
    schema: [
      groupSchema(id),
      {
        type: 'grid',
        name: '',
        schema: [
          { name: 'name', selector: { text: {} } },
          { name: 'icon', selector: { icon: {} } },
        ],
      },
      { name: 'color', selector: { ui_color: { include_state: true } } },
      showSchema(hass),
      { name: 'invert', selector: { boolean: {} } },
      {
        name: 'tap_action',
        selector: {
          ui_action: {
            default_action: memberIds(conf).every(isToggleable) ? 'toggle' : 'more-info',
          },
        },
      },
      { name: 'hold_action', selector: { ui_action: { default_action: 'more-info' } } },
      { name: 'double_tap_action', selector: { ui_action: {} } },
    ],
  };
}

export function buildSchema(hass?: HomeAssistant, config?: RoomCardConfig): Schema[] {
  const t = (key: string): string => localize(hass, `editor.${key}`);
  const items = (list: EntityConfigLike[] | undefined) => (list ?? []).map(normalizeEntity);
  const buttons = items(config?.entities).map((conf, i) => buttonSchema(hass, conf, i));
  const alerts = items(config?.alerts).map((conf, i) => alertSchema(hass, conf, i));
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
        { name: 'auto_sensors', selector: { boolean: {} } },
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
        { name: 'auto_devices', selector: { boolean: {} } },
        { name: 'entities', selector: { entity: { multiple: true, reorder: true } } },
        ...buttons,
      ],
    },
    {
      type: 'expandable',
      name: '',
      flatten: true,
      title: t('section_alerts'),
      icon: 'mdi:alert-circle-outline',
      schema: [
        { name: 'auto_alerts', selector: { boolean: {} } },
        {
          name: 'alerts',
          selector: {
            entity: {
              multiple: true,
              reorder: true,
              filter: { domain: ALERT_DOMAINS },
            },
          },
        },
        ...alerts,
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

/**
 * Config shown in the form: entity lists flattened to ids, defaults filled in,
 * and each button's and alert's own settings in its section.
 */
export function toFormData(config: RoomCardConfig): Record<string, unknown> {
  const sections = Object.fromEntries(
    ITEM_SECTIONS.flatMap(({ list, prefix, keys }) =>
      (config[list] ?? []).map((item) => {
        const conf = normalizeEntity(item);
        const settings: Record<string, unknown> = Object.fromEntries(keys.map((k) => [k, conf[k]]));
        settings.show ??= 'always';
        settings.invert ??= false;
        settings.group = memberIds(conf).slice(1);
        if (list === 'alerts') settings.severity ??= 'auto';
        return [`${prefix}${conf.entity}`, settings];
      }),
    ),
  );
  const auto = Object.fromEntries(AUTO_KEYS.map((key) => [key, autoEnabled(config, key)]));
  return {
    highlight_active: true,
    ...config,
    ...auto,
    entities: entityIdList(config.entities),
    alerts: entityIdList(config.alerts),
    sensors: entityIdList(config.sensors),
    ...sections,
  };
}

/** Values that mean "use the default" in a section. */
const SECTION_DEFAULTS: Record<string, unknown> = {
  color: 'state',
  severity: 'auto',
  show: 'always',
  invert: false,
};

/** Applies a section to its entity, dropping cleared and default values. */
function applySection(
  item: EntityConfigLike,
  keys: readonly string[],
  settings: unknown,
): EntityConfigLike {
  if (!settings || typeof settings !== 'object') return item;
  const form = settings as Record<string, unknown>;
  const { entity, ...rest } = normalizeEntity(item);
  // Keep the entity's other options; take this section's keys (and the
  // group, which "Group with" sets) from the form.
  const conf: Record<string, unknown> = Object.fromEntries(
    Object.entries(rest).filter(([key]) => key !== 'group' && !keys.includes(key)),
  );
  for (const key of keys) {
    const val = form[key];
    if (val !== undefined && val !== '' && SECTION_DEFAULTS[key] !== val) conf[key] = val;
  }
  // "Group with": the item's own entity first, then the others once each.
  const picked = Array.isArray(form.group) ? (form.group as unknown[]) : [];
  const others = [...new Set(picked.filter((id): id is string => typeof id === 'string'))].filter(
    (id) => id !== entity,
  );
  if (others.length > 0) return { group: [entity, ...others], ...conf };
  if (Object.keys(conf).length === 0) return entity;
  // The form's values are untyped; every option of an item is optional.
  return { entity, ...conf };
}

const DEFAULTS: Record<string, unknown> = {
  auto_devices: true,
  auto_sensors: true,
  auto_alerts: true,
  highlight_active: true,
};

/** Applies form output to the previous config, keeping per-entity YAML options. */
export function fromFormData(
  previous: RoomCardConfig,
  value: Record<string, unknown>,
): RoomCardConfig {
  const next: Record<string, unknown> = { ...value, type: previous.type };
  for (const key of LIST_KEYS) {
    next[key] = mergeEntityList(previous[key], value[key] as string[] | undefined);
  }
  for (const { list, prefix, keys } of ITEM_SECTIONS) {
    const items = next[list] as EntityConfigLike[] | undefined;
    next[list] = items?.map((item) =>
      applySection(item, keys, value[`${prefix}${normalizeEntity(item).entity}`]),
    );
  }
  const isSection = (key: string) => ITEM_SECTIONS.some((s) => key.startsWith(s.prefix));
  const kept = Object.entries(next).filter(
    ([key, val]) => !isSection(key) && val !== undefined && val !== '' && DEFAULTS[key] !== val,
  );
  // The form's values are untyped; this is where they become the card config.
  return Object.fromEntries(kept) as unknown as RoomCardConfig;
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
        .schema=${buildSchema(this.hass, this._config)}
        .computeLabel=${this._computeLabel}
        .computeHelper=${this._computeHelper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  private _computeLabel = (
    schema: { name: string },
    _data?: unknown,
    options?: { path?: string[] },
  ): string => {
    const path = options?.path ?? [];
    const scope = path.some((p) => p.startsWith(BUTTON_PREFIX))
      ? 'button_'
      : path.some((p) => p.startsWith(ALERT_PREFIX))
        ? 'alert_'
        : '';
    return localize(this.hass, `editor.${scope}${schema.name}`);
  };

  private _computeHelper = (schema: { name: string }): string | undefined => {
    const key = `editor.helper.${schema.name}`;
    const text = localize(this.hass, key);
    return text === key ? undefined : text;
  };

  private _valueChanged = (ev: CustomEvent<{ value: Record<string, unknown> }>): void => {
    ev.stopPropagation();
    if (!this._config) return;
    const config = fromFormData(this._config, ev.detail.value);
    this._config = config;
    fireEvent(this, 'config-changed', { config });
  };

  static styles = css`
    :host {
      display: block;
    }
  `;
}

/** ha-form is lazy-loaded by Home Assistant; load it via a built-in card editor. */
export async function loadHaForm(): Promise<void> {
  if (customElements.get('ha-form')) return;
  interface CardCtor {
    getConfigElement?: () => Promise<unknown>;
  }
  interface Helpers {
    createCardElement: (c: object) => Promise<{ constructor: CardCtor }>;
  }
  if (!window.loadCardHelpers) return;
  const helpers = (await window.loadCardHelpers()) as Helpers;
  const card = await helpers.createCardElement({ type: 'entities', entities: [] });
  await card.constructor.getConfigElement?.();
}

declare global {
  interface HTMLElementTagNameMap {
    'room-card-pro-editor': RoomCardProEditor;
  }
  interface Window {
    /** Home Assistant's loader for its built-in cards (and their editors). */
    loadCardHelpers?: () => Promise<unknown>;
  }
}
