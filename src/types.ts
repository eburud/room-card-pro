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
  /**
   * Alert severity while on: red, orange or blue, or `none` for the icon's
   * own state color. Errors also pulse.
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
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
}

export type AlertSeverity = 'error' | 'warning' | 'info' | 'none';

/** An item as written in the config: `entity` may be left out when `group` is set. */
export type EntityItem = Omit<EntityConfig, 'entity'> & { entity?: string };

export type EntityConfigLike = string | EntityItem;

export interface RoomCardConfig {
  type: string;
  area?: string;
  name?: string;
  icon?: string;
  color?: string;
  temperature_sensor?: string;
  humidity_sensor?: string;
  sensors?: EntityConfigLike[];
  entities?: EntityConfigLike[];
  alerts?: EntityConfigLike[];
  /** Add devices from the area when `entities` is not set. */
  auto_devices?: boolean;
  /** Add the area's temperature and humidity sensors when not set. */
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
  temperature?: string;
  humidity?: string;
  sensors: EntityConfig[];
  entities: EntityConfig[];
  alerts: EntityConfig[];
}
