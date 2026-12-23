/**
 * Minimal subset of the Home Assistant frontend types used by this card.
 * Kept local so the card does not depend on an outdated helper package.
 */

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown> & {
    friendly_name?: string;
    device_class?: string;
    unit_of_measurement?: string;
    icon?: string;
  };
  last_changed: string;
  last_updated: string;
}

export interface HassEntityRegistryEntry {
  entity_id: string;
  area_id?: string | null;
  device_id?: string | null;
  entity_category?: string | null;
  hidden?: boolean;
}

export interface HassDeviceRegistryEntry {
  id: string;
  area_id?: string | null;
}

export interface HassArea {
  area_id: string;
  name: string;
  icon?: string | null;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  entities?: Record<string, HassEntityRegistryEntry>;
  devices?: Record<string, HassDeviceRegistryEntry>;
  areas?: Record<string, HassArea>;
  locale?: { language: string };
  language?: string;
  formatEntityState?: (stateObj: HassEntity, state?: string) => string;
  callService?: (
    domain: string,
    service: string,
    data?: Record<string, unknown>,
  ) => Promise<unknown>;
}

export interface ActionConfig {
  action: string;
  [key: string]: unknown;
}

export interface EntityConfig {
  /** The entity, or for a group its first member (used for more-info). */
  entity: string;
  /**
   * Several entities shown as one alert or button: on while any member is on.
   * Set instead of `entity`.
   */
  group?: string[];
  name?: string;
  icon?: string;
  /** Button color while on; defaults to the domain's state color. */
  color?: string;
  /** Alerts only: the icon, color and pulse while the alert is on. */
  active?: AlertActive;
  /**
   * Deprecated, use `active`: `error` is red and pulses, `warning` orange,
   * `info` blue and `none` the icon's own color.
   */
  severity?: AlertSeverity;
  /**
   * `always` (default), `active` to show the alert or button only while it is
   * on, or `inactive` to show it only while it is off.
   */
  show?: 'always' | 'active' | 'inactive';
  /**
   * Swaps the look: highlighted while the entity is off and dimmed while it is
   * on. `show` follows the look, so `active` means while highlighted.
   */
  invert?: boolean;
  /**
   * Sensors only: show the sensor's icon before its value. Defaults to the
   * card's `sensor_icons`, or on when `icon` is set.
   */
  show_icon?: boolean;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
}

export type AlertSeverity = 'error' | 'warning' | 'info' | 'none';

/** How an alert looks while it is on. Unset values are automatic. */
export interface AlertActive {
  /** Icon while on. */
  icon?: string;
  /**
   * `card` for the card's color, `state` for the icon's own state color, a
   * Home Assistant color name or any CSS color.
   */
  color?: string;
  pulse?: boolean;
}

export type Aggregate = 'avg' | 'min' | 'max';

/** The room's temperature, humidity or CO₂: one or more sensors. */
export interface ClimateSensor {
  kind: 'temperature' | 'humidity' | 'co2';
  /** At least one sensor. */
  ids: [string, ...string[]];
  aggregate: Aggregate;
}

/**
 * One value in the sensor line. `id` is the entity whose options (such as
 * its icon) apply; `ids` are the sensors combined into the value.
 */
export interface SensorItem {
  id: string;
  ids: string[];
  aggregate: Aggregate;
}

/** An item as written in the config: `entity` may be left out when `group` is set. */
export type EntityItem = Omit<EntityConfig, 'entity'> & { entity?: string };

export type EntityConfigLike = string | EntityItem;

export interface RoomCardConfig {
  type: string;
  area?: string;
  name?: string;
  icon?: string;
  color?: string;
  /** One sensor, or several combined into one value by `temperature_aggregate`. */
  temperature_sensor?: string | string[];
  humidity_sensor?: string | string[];
  co2_sensor?: string | string[];
  /** How several sensors of a kind become one value: `avg` (default), `min` or `max`. */
  temperature_aggregate?: Aggregate;
  humidity_aggregate?: Aggregate;
  co2_aggregate?: Aggregate;
  sensors?: EntityConfigLike[];
  /** Show an icon before each sensor's value. */
  sensor_icons?: boolean;
  entities?: EntityConfigLike[];
  alerts?: EntityConfigLike[];
  /** Add devices from the area when `entities` is not set. */
  auto_devices?: boolean;
  /** Add the area's temperature, humidity and CO₂ sensors when not set. */
  auto_sensors?: boolean;
  /** Add the area's alert sensors when `alerts` is not set. */
  auto_alerts?: boolean;
  highlight_active?: boolean;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
}

/** Fully resolved view model the card renders from. */
export interface ResolvedRoom {
  name: string;
  icon: string;
  /** Temperature, humidity and CO₂, those that are set, in that order. */
  climate: ClimateSensor[];
  sensors: EntityConfig[];
  /** The card's `sensor_icons`. */
  sensorIcons: boolean;
  entities: EntityConfig[];
  alerts: EntityConfig[];
}
