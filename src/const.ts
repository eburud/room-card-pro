declare const __VERSION__: string;

/** Set from package.json by the build (vite.config.ts `define`). */
export const CARD_VERSION: string = __VERSION__;
export const CARD_TAG = 'room-card-pro';
export const EDITOR_TAG = 'room-card-pro-editor';

/** Domains added automatically as device chips when an area is set. */
export const AUTO_ENTITY_DOMAINS = [
  'light',
  'switch',
  'fan',
  'cover',
  'media_player',
  'climate',
  'humidifier',
  'vacuum',
];

/** binary_sensor device classes treated as alerts when an area is set. */
export const ALERT_DEVICE_CLASSES = [
  'door',
  'garage_door',
  'window',
  'opening',
  'motion',
  'occupancy',
  'presence',
  'moisture',
  'smoke',
  'gas',
  'carbon_monoxide',
  'problem',
  'safety',
];

/** Alert severities, from most to least severe. Deprecated: see `active`. */
export const SEVERITIES = ['error', 'warning', 'info', 'none'] as const;

/** What a deprecated `severity` means as `active` settings. */
export const SEVERITY_ACTIVE = {
  error: { color: 'red', pulse: true },
  warning: { color: 'orange' },
  info: { color: 'blue' },
  none: { color: 'state' },
} as const;

/** Keys an alert's `active` settings take. */
export const ACTIVE_KEYS = ['icon', 'color', 'pulse'] as const;

/**
 * Colors offered for an alert that is on, after the card's color (`card`) and
 * the icon's own state color (`state`). Any CSS color also works.
 */
export const ACTIVE_COLORS = [
  'red',
  'pink',
  'purple',
  'indigo',
  'blue',
  'cyan',
  'teal',
  'green',
  'lime',
  'yellow',
  'amber',
  'orange',
  'deep-orange',
  'brown',
  'grey',
] as const;

/** How several sensors of one kind become one value. */
export const AGGREGATES = ['avg', 'min', 'max'] as const;

/**
 * The room's climate sensors, in the order they show: each has its own
 * config keys and the device class the card looks for in the area.
 */
export const CLIMATE_SENSORS = [
  {
    kind: 'temperature',
    key: 'temperature_sensor',
    aggregateKey: 'temperature_aggregate',
    deviceClass: 'temperature',
  },
  {
    kind: 'humidity',
    key: 'humidity_sensor',
    aggregateKey: 'humidity_aggregate',
    deviceClass: 'humidity',
  },
  { kind: 'co2', key: 'co2_sensor', aggregateKey: 'co2_aggregate', deviceClass: 'carbon_dioxide' },
] as const;

/** When an alert or button shows: always (dimmed while off), only while on, or only while off. */
export const SHOW_OPTIONS = ['always', 'active', 'inactive'] as const;

/** Alert device classes that are red and pulse while on, unless `active` says otherwise. */
export const DANGER_DEVICE_CLASSES = [
  'moisture',
  'smoke',
  'gas',
  'carbon_monoxide',
  'problem',
  'safety',
];

/** Domains a tap toggles by default. */
export const TOGGLE_DOMAINS = [
  'light',
  'switch',
  'fan',
  'input_boolean',
  'automation',
  'cover',
  'humidifier',
  'siren',
  'group',
];

export const OFF_STATES = [
  'off',
  'closed',
  'idle',
  'standby',
  'paused',
  'locked',
  'docked',
  'not_home',
  'unavailable',
  'unknown',
];

export const UNAVAILABLE_STATES = ['unavailable', 'unknown'];

/** Lock states that put a lock alert on: anything but locked or locking. */
export const LOCK_ALERT_STATES = ['unlocked', 'unlocking', 'open', 'opening', 'jammed'];

/** Named colors from Home Assistant's ui_color selector. */
export const NAMED_COLORS = [
  'primary',
  'accent',
  'red',
  'pink',
  'purple',
  'deep-purple',
  'indigo',
  'blue',
  'light-blue',
  'cyan',
  'teal',
  'green',
  'light-green',
  'lime',
  'yellow',
  'amber',
  'orange',
  'deep-orange',
  'brown',
  'light-grey',
  'grey',
  'dark-grey',
  'blue-grey',
  'black',
  'white',
];

/** Layout limits: sensors in the two-line block, device buttons, alert badges. */
export const MAX_SENSORS = 6;
export const MAX_ENTITIES = 4;
export const MAX_ALERTS = 6;

/**
 * Alert badge ring, in percent of the circle and degrees (0 = right, 90 = up).
 * The card clips the circle's left and bottom, so the six slots run
 * 26 degrees apart from 113 (upper left) to -17 (right), filled from the left.
 */
export const ALERT_RING = { radius: 38, start: 113, step: 26 };

export const HOLD_DELAY_MS = 500;
export const DOUBLE_TAP_WINDOW_MS = 250;
