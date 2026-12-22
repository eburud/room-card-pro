declare const __VERSION__: string;

export const CARD_VERSION: string = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';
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

/** Alert device classes shown in the danger color instead of the room color. */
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
export const MAX_SENSORS = 4;
export const MAX_ENTITIES = 4;
export const MAX_ALERTS = 6;

/**
 * Alert badge ring, in percent of the circle and degrees (0 = right, 90 = up).
 * The card clips the circle's left and bottom, so six badges
 * are spread 26 degrees apart around 48 degrees, from 113 (upper left) to -17 (right).
 */
export const ALERT_RING = { radius: 38, center: 48, step: 26 };

export const HOLD_DELAY_MS = 500;
export const DOUBLE_TAP_WINDOW_MS = 250;
