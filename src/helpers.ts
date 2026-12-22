import {
  ALERT_DEVICE_CLASSES,
  ALERT_RING,
  AUTO_ENTITY_DOMAINS,
  DANGER_DEVICE_CLASSES,
  MAX_ALERTS,
  MAX_ENTITIES,
  MAX_SENSORS,
  NAMED_COLORS,
  LOCK_ALERT_STATES,
  OFF_STATES,
  SEVERITIES,
  SHOW_OPTIONS,
  TOGGLE_DOMAINS,
  UNAVAILABLE_STATES,
} from './const';
import { localize } from './localize/localize';
import type {
  AlertSeverity,
  EntityConfig,
  EntityConfigLike,
  EntityItem,
  HassEntity,
  HomeAssistant,
  ResolvedRoom,
  RoomCardConfig,
} from './types';

const ENTITY_ID_RE = /^[a-z0-9_]+\.[a-z0-9_]+$/;

/**
 * The dashboard's language for config errors. setConfig runs before the card
 * gets `hass`, so read the language Home Assistant sets on <html lang>.
 */
function pageLanguage(): HomeAssistant {
  return { states: {}, language: document.documentElement.lang || 'en' };
}

/** A configuration error with a translated message (`error.<key>` in the language files). */
export class ConfigError extends Error {
  constructor(key: string, params: Record<string, string | number> = {}) {
    super(localize(pageLanguage(), `error.${key}`, params));
    this.name = 'ConfigError';
  }
}

export function computeDomain(entityId: string): string {
  return entityId.slice(0, entityId.indexOf('.'));
}

export function normalizeEntity(item: EntityConfigLike): EntityConfig {
  if (typeof item === 'string') return { entity: item };
  return { ...item, entity: item.entity ?? item.group?.[0] ?? '' };
}

/** The entities an item stands for: a group's members, or its one entity. */
export function memberIds(conf: EntityConfig): string[] {
  return conf.group ?? [conf.entity];
}

function isEntityId(id: unknown): boolean {
  return typeof id === 'string' && ENTITY_ID_RE.test(id);
}

function validateEntityList(list: unknown, key: string, groups: boolean): void {
  if (list === undefined) return;
  if (!Array.isArray(list)) throw new ConfigError('not_a_list', { key });
  list.forEach((item: unknown, i) => {
    if (typeof item === 'string') {
      if (!isEntityId(item)) throw new ConfigError('invalid_list_item', { key, i });
      return;
    }
    const conf = item as EntityItem | null;
    if (groups && conf?.group !== undefined) {
      const g: unknown = conf.group;
      if (
        conf.entity !== undefined ||
        !Array.isArray(g) ||
        g.length === 0 ||
        !g.every(isEntityId)
      ) {
        throw new ConfigError('invalid_group', { key, i });
      }
      return;
    }
    if (!isEntityId(conf?.entity)) throw new ConfigError('invalid_list_item', { key, i });
  });
}

/** Validates a user config. Throws ConfigError with a readable message. */
export function validateConfig(config: unknown): RoomCardConfig {
  if (!config || typeof config !== 'object') throw new ConfigError('invalid_config');
  const c = config as RoomCardConfig;
  if (!c.area && !c.name && !c.entities?.length) {
    throw new ConfigError('missing_target');
  }
  for (const key of ['temperature_sensor', 'humidity_sensor'] as const) {
    const v = c[key];
    if (v !== undefined && (typeof v !== 'string' || !ENTITY_ID_RE.test(v))) {
      throw new ConfigError('invalid_entity', { key });
    }
  }
  validateEntityList(c.entities, 'entities', true);
  validateEntityList(c.sensors, 'sensors', false);
  validateEntityList(c.alerts, 'alerts', true);
  for (const key of ['entities', 'alerts'] as const) {
    c[key]?.forEach((item, i) => {
      if (typeof item === 'string') return;
      if (item.show !== undefined && !SHOW_OPTIONS.includes(item.show)) {
        throw new ConfigError('invalid_show', { key, i });
      }
      if (item.invert !== undefined && typeof item.invert !== 'boolean') {
        throw new ConfigError('invalid_invert', { key, i });
      }
    });
  }
  c.alerts?.forEach((item, i) => {
    const severity = typeof item === 'string' ? undefined : item.severity;
    if (severity !== undefined && !SEVERITIES.includes(severity)) {
      throw new ConfigError('invalid_severity', { i });
    }
  });
  // Longer lists are allowed: the card draws as many as fit (see visibleItems
  // and visibleSensorIds).
  return c;
}

/**
 * Sensor order: temperature and humidity first, then `sensors` in list order.
 * A temperature or humidity sensor that is also in `sensors` takes that place
 * instead, so the order can be set freely.
 */
function orderedSensorIds(
  temperature: string | undefined,
  humidity: string | undefined,
  sensors: string[],
): string[] {
  const first = [temperature, humidity].filter((id): id is string => !!id && !sensors.includes(id));
  return [...new Set([...first, ...sensors])];
}

/** The sensors to show, in order, skipping entities that do not exist, at most MAX_SENSORS. */
export function visibleSensorIds(hass: HomeAssistant, room: ResolvedRoom): string[] {
  return orderedSensorIds(
    room.temperature,
    room.humidity,
    room.sensors.map((s) => s.entity),
  )
    .filter((id) => !!hass.states[id])
    .slice(0, MAX_SENSORS);
}

/**
 * Positions for `count` alert badges on a ring around the room icon, as
 * percentages of the circle. The ring shares the circle's center. Its six
 * slots cover the part of it that the card does not clip, and badges fill
 * them from the left, ALERT_RING.step degrees apart.
 */
export function alertRingPositions(count: number): { x: number; y: number }[] {
  return Array.from({ length: Math.min(count, MAX_ALERTS) }, (_, i) => alertRingPosition(i));
}

/** Position of alert slot `i` on the ring, as a percentage of the icon box. */
export function alertRingPosition(i: number): { x: number; y: number } {
  const { radius, start, step } = ALERT_RING;
  const angle = ((start - i * step) * Math.PI) / 180;
  return {
    x: Math.round((50 + radius * Math.cos(angle)) * 10) / 10,
    y: Math.round((50 - radius * Math.sin(angle)) * 10) / 10,
  };
}

/**
 * An alert's severity: the configured one, else 'error' for leaks, smoke,
 * gas and other danger classes, else undefined (the room color).
 */
export function alertSeverity(
  conf: EntityConfig,
  stateObj: HassEntity | undefined,
): AlertSeverity | undefined {
  if (conf.severity) return conf.severity;
  if (stateObj?.state === 'jammed') return 'error';
  return DANGER_DEVICE_CLASSES.includes(deviceClass(stateObj) ?? '') ? 'error' : undefined;
}

/**
 * Whether an alert is on: a binary sensor while 'on', a lock while it is not
 * locked (unlocked, open, jammed, or on its way there).
 */
export function isAlertOn(stateObj: HassEntity | undefined): boolean {
  if (!stateObj) return false;
  if (computeDomain(stateObj.entity_id) === 'lock') {
    return LOCK_ALERT_STATES.includes(stateObj.state);
  }
  return stateObj.state === 'on';
}

/**
 * Items to show, in order: those shown only while on or only while off come
 * first, in list order, while `isOn` (highlighted) says they are in that state, so what just
 * happened is seen first; then those shown always, in list order. At most
 * `max`: when there are more, the last ones shown always are left out.
 */
function visibleItems(
  items: EntityConfig[],
  isOn: (item: EntityConfig) => boolean,
  max: number,
): EntityConfig[] {
  const always = items.filter((item) => item.show === undefined || item.show === 'always');
  const shownNow = items.filter(
    (item) => (item.show === 'active' && isOn(item)) || (item.show === 'inactive' && !isOn(item)),
  );
  return [...shownNow, ...always].slice(0, max);
}

/**
 * Whether an alert is highlighted: while on (see isAlertOn), or while off
 * with `invert`. Never while unavailable or missing.
 */
export function alertHighlighted(conf: EntityConfig, stateObj: HassEntity | undefined): boolean {
  if (isUnavailable(stateObj)) return false;
  return isAlertOn(stateObj) !== (conf.invert === true);
}

/**
 * Whether a device button is highlighted: while the device is active, or
 * while it is off with `invert`. Never while unavailable or missing.
 */
export function buttonHighlighted(conf: EntityConfig, stateObj: HassEntity | undefined): boolean {
  if (isUnavailable(stateObj)) return false;
  return isActive(stateObj) !== (conf.invert === true);
}

/**
 * The member whose state an item shows. For a group: a highlighted member,
 * an erroring one first for alerts; else the first available one; else the
 * first. A single entity is its own member. Undefined if none exists.
 */
export function shownMember(
  hass: HomeAssistant,
  conf: EntityConfig,
  kind: 'alert' | 'button',
): HassEntity | undefined {
  const members = memberIds(conf)
    .map((id) => hass.states[id])
    .filter((s): s is HassEntity => !!s);
  const lit = members.filter((s) =>
    kind === 'alert' ? alertHighlighted(conf, s) : buttonHighlighted(conf, s),
  );
  return (
    (kind === 'alert' ? lit.find((s) => alertSeverity(conf, s) === 'error') : undefined) ??
    lit[0] ??
    members.find((s) => !isUnavailable(s)) ??
    members[0]
  );
}

/** How many of a group's members are highlighted, and how many it has. */
export function groupCount(
  hass: HomeAssistant,
  conf: EntityConfig,
  kind: 'alert' | 'button',
): { on: number; total: number } {
  const ids = memberIds(conf);
  const on = ids.filter((id) =>
    kind === 'alert'
      ? alertHighlighted(conf, hass.states[id])
      : buttonHighlighted(conf, hass.states[id]),
  ).length;
  return { on, total: ids.length };
}

/** The alerts on the ring, at most MAX_ALERTS, by whether each is highlighted. */
export function visibleAlerts(hass: HomeAssistant, alerts: EntityConfig[]): EntityConfig[] {
  return visibleItems(
    alerts,
    (a) => alertHighlighted(a, shownMember(hass, a, 'alert')),
    MAX_ALERTS,
  );
}

/** The device buttons, top to bottom, at most MAX_ENTITIES, by whether each is highlighted. */
export function visibleButtons(hass: HomeAssistant, entities: EntityConfig[]): EntityConfig[] {
  return visibleItems(
    entities,
    (e) => buttonHighlighted(e, shownMember(hass, e, 'button')),
    MAX_ENTITIES,
  );
}

/**
 * Home Assistant's own color for an alert that is on: a lock's color for its
 * state, or a binary sensor's "on" color for its device class.
 */
export function stateColor(stateObj: HassEntity | undefined): string {
  if (stateObj && computeDomain(stateObj.entity_id) === 'lock') {
    return lockColor(stateObj.state);
  }
  const active = 'var(--state-binary_sensor-active-color, var(--rcp-accent))';
  const cls = deviceClass(stateObj);
  return cls ? `var(--state-binary_sensor-${cls}-on-color, ${active})` : active;
}

/** Home Assistant's color for a lock state, such as unlocked or jammed. */
export function lockColor(state: string): string {
  return `var(--state-lock-${state}-color, var(--rcp-accent))`;
}

/** Entity ids assigned to an area directly or through their device. */
export function areaEntityIds(hass: HomeAssistant, areaId: string): string[] {
  const entities = hass.entities ?? {};
  const devices = hass.devices ?? {};
  return Object.values(entities)
    .filter((e) => {
      if (e.hidden || e.entity_category) return false;
      if (e.area_id) return e.area_id === areaId;
      return !!e.device_id && devices[e.device_id]?.area_id === areaId;
    })
    .map((e) => e.entity_id)
    .filter((id) => id in hass.states)
    .sort();
}

export function deviceClass(stateObj: HassEntity | undefined): string | undefined {
  return stateObj?.attributes.device_class;
}

export function isUnavailable(stateObj: HassEntity | undefined): boolean {
  return !stateObj || UNAVAILABLE_STATES.includes(stateObj.state);
}

export function isActive(stateObj: HassEntity | undefined): boolean {
  if (!stateObj) return false;
  return !OFF_STATES.includes(stateObj.state);
}

export function isToggleable(entityId: string): boolean {
  return TOGGLE_DOMAINS.includes(computeDomain(entityId));
}

function findSensor(hass: HomeAssistant, ids: string[], cls: string): string | undefined {
  return ids.find((id) => computeDomain(id) === 'sensor' && deviceClass(hass.states[id]) === cls);
}

/** Formats a numeric sensor, falling back to raw state + unit. */
export function formatState(hass: HomeAssistant, stateObj: HassEntity): string {
  if (hass.formatEntityState) return hass.formatEntityState(stateObj);
  const unit = stateObj.attributes.unit_of_measurement;
  return unit ? `${stateObj.state} ${unit}` : stateObj.state;
}

export function entityName(hass: HomeAssistant, conf: EntityConfig): string {
  if (conf.name) return conf.name;
  return memberIds(conf)
    .map((id) => hass.states[id]?.attributes.friendly_name ?? id)
    .join(', ');
}

export const AUTO_KEYS = ['auto_devices', 'auto_sensors', 'auto_alerts'] as const;
export type AutoKey = (typeof AUTO_KEYS)[number];

/**
 * Whether the card adds devices, sensors or alerts from the area. Each has
 * its own setting, on by default.
 */
export function autoEnabled(config: RoomCardConfig, key: AutoKey): boolean {
  return config[key] ?? true;
}

/** Resolves config + area registry data into everything the card renders. */
export function resolveRoom(hass: HomeAssistant, config: RoomCardConfig): ResolvedRoom {
  const area = config.area ? hass.areas?.[config.area] : undefined;
  const areaIds = config.area ? areaEntityIds(hass, config.area) : [];
  const autoSensors = autoEnabled(config, 'auto_sensors');

  const entities = config.entities
    ? config.entities.map(normalizeEntity)
    : autoEnabled(config, 'auto_devices')
      ? areaIds
          .filter((id) => AUTO_ENTITY_DOMAINS.includes(computeDomain(id)))
          .slice(0, MAX_ENTITIES)
          .map((entity) => ({ entity }))
      : [];

  const alerts = config.alerts
    ? config.alerts.map(normalizeEntity)
    : autoEnabled(config, 'auto_alerts')
      ? areaIds
          .filter(
            (id) =>
              computeDomain(id) === 'binary_sensor' &&
              ALERT_DEVICE_CLASSES.includes(deviceClass(hass.states[id]) ?? ''),
          )
          .slice(0, MAX_ALERTS)
          .map((entity) => ({ entity }))
      : [];

  return {
    name: config.name ?? area?.name ?? config.area ?? '',
    icon: config.icon ?? area?.icon ?? 'mdi:home',
    temperature:
      config.temperature_sensor ??
      (autoSensors ? findSensor(hass, areaIds, 'temperature') : undefined),
    humidity:
      config.humidity_sensor ?? (autoSensors ? findSensor(hass, areaIds, 'humidity') : undefined),
    sensors: (config.sensors ?? []).map(normalizeEntity),
    entities,
    alerts,
  };
}

/** All entity ids the card depends on, used to skip needless re-renders. */
export function trackedEntityIds(room: ResolvedRoom): string[] {
  const ids = [
    room.temperature,
    room.humidity,
    ...room.sensors.map((s) => s.entity),
    ...room.entities.flatMap(memberIds),
    ...room.alerts.flatMap(memberIds),
  ].filter((id): id is string => !!id);
  return [...new Set(ids)];
}

export function hasRelevantChange(
  oldHass: HomeAssistant | undefined,
  newHass: HomeAssistant,
  ids: string[],
): boolean {
  if (!oldHass) return true;
  if (
    oldHass.locale !== newHass.locale ||
    oldHass.areas !== newHass.areas ||
    oldHass.entities !== newHass.entities ||
    // A device moved to another area takes its entities with it.
    oldHass.devices !== newHass.devices
  ) {
    return true;
  }
  return ids.some((id) => oldHass.states[id] !== newHass.states[id]);
}

/** Maps a ui_color name or raw CSS color to a CSS value. */
export function resolveColor(color: string | undefined): string | undefined {
  if (!color || color === 'state' || color === 'none') return undefined;
  if (NAMED_COLORS.includes(color)) return `var(--${color}-color)`;
  return color;
}

/** Default chip actions: toggle toggleable domains, else more-info. */
export function withDefaultActions(conf: EntityConfig): EntityConfig {
  return {
    ...conf,
    tap_action: conf.tap_action ?? {
      action: memberIds(conf).every(isToggleable) ? 'toggle' : 'more-info',
    },
    hold_action: conf.hold_action ?? { action: 'more-info' },
  };
}

/**
 * Merges a new list of entity ids from the visual editor into the existing
 * list, keeping per-entity options for ids that are still present.
 */
export function mergeEntityList(
  existing: EntityConfigLike[] | undefined,
  ids: string[] | undefined,
): EntityConfigLike[] | undefined {
  if (!ids || ids.length === 0) return undefined;
  // A group is keyed by its first member, which stands for it in the picker.
  const byId = new Map((existing ?? []).map((e) => [normalizeEntity(e).entity, e]));
  return ids.map((id) => byId.get(id) ?? id);
}

/** Entity ids for the editor's picker: a group shows as its first member. */
export function entityIdList(list: EntityConfigLike[] | undefined): string[] | undefined {
  return list?.map((e) => normalizeEntity(e).entity);
}
