import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { fireEvent } from './actions';
import { ACTIVE_COLORS, AGGREGATES, CLIMATE_SENSORS, EDITOR_TAG, SHOW_OPTIONS } from './const';
import {
  AUTO_KEYS,
  activeSettings,
  autoEnabled,
  entityIdList,
  isToggleable,
  memberIds,
  mergeEntityList,
  normalizeEntity,
  sensorList,
} from './helpers';
import { localize } from './localize/localize';
import type {
  AlertActive,
  EntityConfig,
  EntityConfigLike,
  HomeAssistant,
  RoomCardConfig,
} from './types';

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
  'active',
  'show',
  'invert',
  'tap_action',
];

/** Form key of a sensor's settings section. */
export const SENSOR_PREFIX = 'sensor__';
const SENSOR_KEYS: readonly (keyof EntityConfig)[] = ['show_icon', 'icon'];

/** Per-item sections: the list they belong to, their form prefix and fields. */
const ITEM_SECTIONS = [
  { list: 'entities', prefix: BUTTON_PREFIX, keys: BUTTON_KEYS },
  { list: 'alerts', prefix: ALERT_PREFIX, keys: ALERT_KEYS },
  { list: 'sensors', prefix: SENSOR_PREFIX, keys: SENSOR_KEYS },
] as const;

/**
 * Whether a sensor shows its icon when its own `show_icon` is not set: when
 * it has its own icon, or the card shows sensor icons.
 */
function sensorIconDefault(conf: EntityConfig, sensorIcons: unknown): boolean {
  return conf.icon !== undefined || sensorIcons === true;
}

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

/** A dropdown of `values`, labeled from `editor.<prefix><value>`. */
function selectOptions(
  hass: HomeAssistant | undefined,
  prefix: string,
  values: readonly string[],
): { value: string; label: string }[] {
  return values.map((value) => ({ value, label: localize(hass, `editor.${prefix}${value}`) }));
}

/**
 * "When on": an alert's icon, color and pulse while it is on. The color can
 * also be typed as any CSS color.
 */
function activeSchema(hass: HomeAssistant | undefined): Schema {
  return {
    type: 'expandable',
    name: 'active',
    title: localize(hass, 'editor.alert_active'),
    icon: 'mdi:alert',
    schema: [
      { name: 'icon', selector: { icon: {} } },
      {
        name: 'color',
        selector: {
          select: {
            mode: 'dropdown',
            custom_value: true,
            options: selectOptions(hass, 'color_', ['auto', 'card', 'state', ...ACTIVE_COLORS]),
          },
        },
      },
      {
        name: 'pulse',
        selector: {
          select: {
            mode: 'dropdown',
            options: selectOptions(hass, 'pulse_', ['auto', 'on', 'off']),
          },
        },
      },
    ],
  };
}

/** An alert's `active` settings as the form shows them: automatic where unset. */
function activeToForm(conf: EntityConfig): Record<string, unknown> {
  const { icon, color, pulse } = activeSettings(conf);
  return {
    icon,
    color: color ?? 'auto',
    pulse: pulse === undefined ? 'auto' : pulse ? 'on' : 'off',
  };
}

/** The form's "When on" values as `active` settings, or undefined when all are automatic. */
function activeFromForm(value: unknown): AlertActive | undefined {
  const form = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const active: AlertActive = {};
  if (typeof form.icon === 'string' && form.icon) active.icon = form.icon;
  if (typeof form.color === 'string' && form.color && form.color !== 'auto') {
    active.color = form.color;
  }
  if (form.pulse === 'on' || form.pulse === 'off') active.pulse = form.pulse === 'on';
  return Object.keys(active).length > 0 ? active : undefined;
}

/** A collapsible section with one alert's own settings. */
function alertSchema(hass: HomeAssistant | undefined, conf: EntityConfig, index: number): Schema {
  const id = conf.entity;
  const name = sectionName(hass, conf);
  return {
    type: 'expandable',
    name: `${ALERT_PREFIX}${id}`,
    title: localize(hass, 'editor.alert_title', { n: index + 1, name }),
    icon: 'mdi:alert-circle-outline',
    schema: [
      groupSchema(id, ALERT_DOMAINS),
      activeSchema(hass),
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

/**
 * The pickers for temperature, humidity and CO₂. Each takes one sensor or
 * several; with several, a dropdown picks how they become one value.
 */
function climateSchema(hass: HomeAssistant | undefined, config?: RoomCardConfig): Schema[] {
  return CLIMATE_SENSORS.flatMap(({ key, aggregateKey, deviceClass }) => {
    const picker: Schema = {
      name: key,
      selector: {
        entity: { multiple: true, filter: { domain: 'sensor', device_class: deviceClass } },
      },
    };
    if (sensorList(config?.[key]).length < 2) return [picker];
    const aggregate: Schema = {
      name: aggregateKey,
      selector: {
        select: {
          mode: 'dropdown',
          options: AGGREGATES.map((value) => ({
            value,
            label: localize(hass, `editor.aggregate_${value}`),
          })),
        },
      },
    };
    return [picker, aggregate];
  });
}

/** A collapsible section with one sensor's own settings. */
function sensorSchema(hass: HomeAssistant | undefined, conf: EntityConfig, index: number): Schema {
  const name = sectionName(hass, conf);
  return {
    type: 'expandable',
    name: `${SENSOR_PREFIX}${conf.entity}`,
    title: localize(hass, 'editor.sensor_title', { n: index + 1, name }),
    icon: 'mdi:gauge',
    schema: [
      { name: 'show_icon', selector: { boolean: {} } },
      { name: 'icon', selector: { icon: {} } },
    ],
  };
}

export function buildSchema(hass?: HomeAssistant, config?: RoomCardConfig): Schema[] {
  const t = (key: string): string => localize(hass, `editor.${key}`);
  const items = (list: EntityConfigLike[] | undefined) => (list ?? []).map(normalizeEntity);
  const buttons = items(config?.entities).map((conf, i) => buttonSchema(hass, conf, i));
  const alerts = items(config?.alerts).map((conf, i) => alertSchema(hass, conf, i));
  const sensors = items(config?.sensors).map((conf, i) => sensorSchema(hass, conf, i));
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
        ...climateSchema(hass, config),
        {
          name: 'sensors',
          selector: { entity: { multiple: true, reorder: true, filter: { domain: 'sensor' } } },
        },
        { name: 'sensor_icons', selector: { boolean: {} } },
        ...sensors,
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
        if (list === 'sensors') {
          settings.show_icon ??= sensorIconDefault(conf, config.sensor_icons);
        } else {
          settings.show ??= 'always';
          settings.invert ??= false;
          settings.group = memberIds(conf).slice(1);
        }
        if (list === 'alerts') settings.active = activeToForm(conf);
        return [`${prefix}${conf.entity}`, settings];
      }),
    ),
  );
  const auto = Object.fromEntries(AUTO_KEYS.map((key) => [key, autoEnabled(config, key)]));
  const climate = Object.fromEntries(
    CLIMATE_SENSORS.flatMap(({ key, aggregateKey }): [string, unknown][] => [
      [key, config[key] === undefined ? undefined : sensorList(config[key])],
      [aggregateKey, config[aggregateKey] ?? 'avg'],
    ]),
  );
  return {
    highlight_active: true,
    ...config,
    ...auto,
    ...climate,
    entities: entityIdList(config.entities),
    alerts: entityIdList(config.alerts),
    sensors: entityIdList(config.sensors),
    ...sections,
  };
}

/** Values that mean "use the default" in a section. */
const SECTION_DEFAULTS: Record<string, unknown> = {
  color: 'state',
  show: 'always',
  invert: false,
};

/**
 * Applies a section to its entity, dropping cleared and default values. A
 * sensor's `show_icon` is dropped when it matches what the sensor would do
 * without it.
 */
function applySection(
  item: EntityConfigLike,
  keys: readonly string[],
  settings: unknown,
  sensorIcons: unknown,
): EntityConfigLike {
  if (!settings || typeof settings !== 'object') return item;
  const form = settings as Record<string, unknown>;
  const { entity, ...rest } = normalizeEntity(item);
  const iconDefault = sensorIconDefault(
    { entity, icon: typeof form.icon === 'string' && form.icon ? form.icon : undefined },
    sensorIcons,
  );
  // Keep the entity's other options; take this section's keys (and the
  // group, which "Group with" sets) from the form.
  // A deprecated severity becomes "When on" settings, so it is not kept.
  const conf: Record<string, unknown> = Object.fromEntries(
    Object.entries(rest).filter(
      ([key]) => key !== 'group' && key !== 'severity' && !keys.includes(key),
    ),
  );
  for (const key of keys) {
    const val = key === 'active' ? activeFromForm(form.active) : form[key];
    const fallback = key === 'show_icon' ? iconDefault : SECTION_DEFAULTS[key];
    if (val !== undefined && val !== '' && fallback !== val) conf[key] = val;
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
  sensor_icons: false,
  temperature_aggregate: 'avg',
  humidity_aggregate: 'avg',
  co2_aggregate: 'avg',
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
  // One climate sensor is saved as an id, several as a list. How they are
  // combined only matters, and is only kept, with several.
  for (const { key, aggregateKey } of CLIMATE_SENSORS) {
    const picked: unknown = value[key];
    const ids = Array.isArray(picked) ? (picked as string[]) : sensorList(picked as string);
    next[key] = ids.length > 1 ? ids : ids[0];
    if (ids.length < 2) next[aggregateKey] = undefined;
  }
  for (const key of LIST_KEYS) {
    next[key] = mergeEntityList(previous[key], value[key] as string[] | undefined);
  }
  for (const { list, prefix, keys } of ITEM_SECTIONS) {
    const items = next[list] as EntityConfigLike[] | undefined;
    next[list] = items?.map((item) =>
      applySection(
        item,
        keys,
        value[`${prefix}${normalizeEntity(item).entity}`],
        value.sensor_icons,
      ),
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
    if (path.includes('active')) return localize(this.hass, `editor.active_${schema.name}`);
    const scope = path.some((p) => p.startsWith(BUTTON_PREFIX))
      ? 'button_'
      : path.some((p) => p.startsWith(ALERT_PREFIX))
        ? 'alert_'
        : path.some((p) => p.startsWith(SENSOR_PREFIX))
          ? 'sensor_'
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
