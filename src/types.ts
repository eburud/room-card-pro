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
  entity: string;
  name?: string;
  icon?: string;
  show_state?: boolean;
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
}

export type EntityConfigLike = string | EntityConfig;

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
  auto_entities?: boolean;
  show_entity_names?: boolean;
  show_entity_states?: boolean;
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
