/**
 * Local preview with a mocked Home Assistant. Not part of the card bundle.
 * Run `npm run dev` and open /demo/.
 */
import * as mdi from '@mdi/js';
import type { ActionKind, ActionTarget } from '../src/actions';
import '../src/room-card-pro';
import type { HassEntity, HomeAssistant, RoomCardConfig } from '../src/types';

const ICONS: Record<string, string> = {
  light: 'mdi:lightbulb',
  switch: 'mdi:toggle-switch',
  media_player: 'mdi:television',
  fan: 'mdi:fan',
  binary_sensor: 'mdi:window-open-variant',
  sensor: 'mdi:gauge',
};

function mdiPath(name: string): string {
  const key =
    'mdi' + name.replace('mdi:', '').replace(/(^|-)(\w)/g, (_m, _d, c: string) => c.toUpperCase());
  return (mdi as Record<string, string>)[key] ?? mdi.mdiHelpCircle;
}

class StubIcon extends HTMLElement {
  set icon(v: string) {
    this.setAttribute('icon', v);
  }
  static observedAttributes = ['icon'];
  attributeChangedCallback() {
    this.draw(this.getAttribute('icon') ?? '');
  }
  draw(name: string) {
    this.style.display = 'inline-flex';
    this.innerHTML = `<svg viewBox="0 0 24 24" width="var(--mdc-icon-size, 24px)" style="width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);fill:currentColor"><path d="${mdiPath(name)}"/></svg>`;
  }
}
customElements.define('ha-icon', StubIcon);
customElements.define(
  'ha-state-icon',
  class extends StubIcon {
    set stateObj(s: HassEntity) {
      const domain = s.entity_id.split('.')[0] ?? '';
      this.draw(s.attributes.icon ?? ICONS[domain] ?? 'mdi:circle');
    }
    set hass(_h: unknown) {
      // The stub draws from stateObj alone.
    }
  },
);
customElements.define(
  'ha-card',
  class extends HTMLElement {
    // Like the real ha-card: styles live in its own shadow root, so the card can override them.
    constructor() {
      super();
      this.attachShadow({ mode: 'open' }).innerHTML =
        '<style>:host{display:block;background:var(--card-background-color,#fff);' +
        'border-radius:12px;border:1px solid var(--divider-color,#e0e0e0)}</style><slot></slot>';
    }
  },
);

const s = (id: string, state: string, attributes: HassEntity['attributes'] = {}): HassEntity => ({
  entity_id: id,
  state,
  attributes,
  last_changed: '',
  last_updated: '',
});

const t = (id: string, v: string) =>
  s(id, v, { device_class: 'temperature', unit_of_measurement: '°C' });
const h = (id: string, v: string) =>
  s(id, v, { device_class: 'humidity', unit_of_measurement: '%' });
const bs = (id: string, cls: string, icon: string, name: string, state = 'on') =>
  s(id, state, { device_class: cls, icon, friendly_name: name });

let hass: HomeAssistant = {
  locale: { language: 'en' },
  areas: {
    bathroom: { area_id: 'bathroom', name: 'Bathroom', icon: 'mdi:bathtub-outline' },
    living_room: { area_id: 'living_room', name: 'Living room', icon: 'mdi:sofa-outline' },
    kitchen: { area_id: 'kitchen', name: 'Kitchen', icon: 'mdi:stove' },
  },
  entities: {},
  devices: {},
  states: Object.fromEntries(
    [
      t('sensor.bathroom_temperature', '23.4'),
      h('sensor.bathroom_humidity', '68'),
      s('light.bathroom_mirror', 'on', { friendly_name: 'Mirror light', icon: 'mdi:mirror' }),
      s('switch.towel_rail', 'on', { friendly_name: 'Towel rail', icon: 'mdi:heating-coil' }),
      s('fan.bathroom_extractor', 'off', { friendly_name: 'Extractor fan', icon: 'mdi:fan' }),
      bs('binary_sensor.bathroom_presence', 'occupancy', 'mdi:account', 'Presence'),
      bs('binary_sensor.washer_leak', 'moisture', 'mdi:water', 'Leak under washer'),
      bs('binary_sensor.bathroom_window', 'window', 'mdi:window-closed-variant', 'Window', 'off'),

      t('sensor.living_room_temperature', '21.2'),
      h('sensor.living_room_humidity', '41'),
      s('light.reading_lamp', 'on', { friendly_name: 'Reading lamp', icon: 'mdi:floor-lamp' }),
      s('media_player.living_room_speaker', 'playing', {
        friendly_name: 'Speaker',
        icon: 'mdi:speaker',
      }),
      s('cover.living_room_blinds', 'closed', {
        friendly_name: 'Blinds',
        icon: 'mdi:blinds-horizontal-closed',
      }),
      s('sensor.living_room_co2', '540', { friendly_name: 'CO₂', unit_of_measurement: 'ppm' }),
      s('sensor.living_room_lux', '230', { friendly_name: 'Light', unit_of_measurement: 'lx' }),
      s('sensor.living_room_noise', '38', { friendly_name: 'Noise', unit_of_measurement: 'dB' }),
      s('sensor.living_room_pm25', '6', { friendly_name: 'PM2.5', unit_of_measurement: 'µg/m³' }),
      s('light.living_room_ceiling', 'off', {
        friendly_name: 'Ceiling',
        icon: 'mdi:ceiling-light',
      }),
      bs('binary_sensor.terrace_door', 'door', 'mdi:door-sliding', 'Terrace door', 'off'),
      bs('binary_sensor.living_room_window', 'window', 'mdi:window-open-variant', 'Window'),
      bs('binary_sensor.living_room_motion', 'motion', 'mdi:walk', 'Motion'),
      bs('binary_sensor.sofa_presence', 'presence', 'mdi:account', 'Sofa'),
      bs('binary_sensor.tv_vibration', 'vibration', 'mdi:vibrate', 'TV stand', 'off'),
      bs('binary_sensor.living_room_smoke', 'smoke', 'mdi:smoke-detector', 'Smoke', 'off'),

      t('sensor.kitchen_temperature', '20.1'),
      h('sensor.kitchen_humidity', '47'),
      s('light.kitchen_counter', 'off', { friendly_name: 'Counter lights', icon: 'mdi:led-strip' }),
      s('switch.coffee_machine', 'off', {
        friendly_name: 'Coffee machine',
        icon: 'mdi:coffee-maker',
      }),
      s('switch.dishwasher', 'unavailable', {
        friendly_name: 'Dishwasher',
        icon: 'mdi:dishwasher',
      }),
      bs('binary_sensor.kitchen_window', 'window', 'mdi:window-closed', 'Kitchen window', 'off'),
      bs('binary_sensor.kitchen_motion', 'motion', 'mdi:walk', 'Motion'),
      bs('binary_sensor.sink_leak', 'moisture', 'mdi:water-alert', 'Leak under sink'),
      bs('binary_sensor.kitchen_smoke', 'smoke', 'mdi:smoke-detector', 'Smoke', 'off'),
    ].map((e) => [e.entity_id, e]),
  ),
};

const configs: RoomCardConfig[] = [
  {
    type: 'custom:room-card-pro',
    area: 'bathroom',
    color: 'cyan',
    temperature_sensor: 'sensor.bathroom_temperature',
    humidity_sensor: 'sensor.bathroom_humidity',
    entities: [
      'light.bathroom_mirror',
      'switch.towel_rail',
      { entity: 'fan.bathroom_extractor', show: 'active' },
    ],
    alerts: [
      'binary_sensor.bathroom_presence',
      'binary_sensor.bathroom_window',
      { entity: 'binary_sensor.washer_leak', show: 'active' },
    ],
  },
  {
    type: 'custom:room-card-pro',
    area: 'living_room',
    color: 'amber',
    temperature_sensor: 'sensor.living_room_temperature',
    humidity_sensor: 'sensor.living_room_humidity',
    sensors: [
      'sensor.living_room_co2',
      'sensor.living_room_lux',
      'sensor.living_room_noise',
      'sensor.living_room_pm25',
    ],
    entities: [
      'light.living_room_ceiling',
      'light.reading_lamp',
      'media_player.living_room_speaker',
      'cover.living_room_blinds',
    ],
    alerts: [
      'binary_sensor.terrace_door',
      { entity: 'binary_sensor.living_room_window', active: { color: 'orange' } },
      { entity: 'binary_sensor.living_room_motion', active: { color: 'blue' } },
      'binary_sensor.sofa_presence',
      'binary_sensor.tv_vibration',
      'binary_sensor.living_room_smoke',
    ],
  },
  {
    type: 'custom:room-card-pro',
    area: 'kitchen',
    color: 'deep-orange',
    temperature_sensor: 'sensor.kitchen_temperature',
    humidity_sensor: 'sensor.kitchen_humidity',
    entities: ['light.kitchen_counter', 'switch.coffee_machine', 'switch.dishwasher'],
    alerts: [
      'binary_sensor.kitchen_motion',
      'binary_sensor.kitchen_window',
      { entity: 'binary_sensor.sink_leak', show: 'active' },
      { entity: 'binary_sensor.kitchen_smoke', show: 'active' },
    ],
  },
];

const cards = configs.map((config) => {
  const card = document.createElement('room-card-pro');
  card.setConfig(config);
  card.hass = hass;
  document.getElementById('cards')!.appendChild(card);
  return card;
});

// Emulate Home Assistant's action handler so taps toggle in the demo.
document.addEventListener('hass-action', (ev) => {
  const { config, action } = (ev as CustomEvent<{ config: ActionTarget; action: ActionKind }>)
    .detail;
  const act = config[`${action}_action`]?.action;
  const id = config.entity;
  const cur = id ? hass.states[id] : undefined;
  if (act !== 'toggle' || !id || !cur) return;
  const next = cur.state === 'on' ? 'off' : 'on';
  hass = { ...hass, states: { ...hass.states, [id]: { ...cur, state: next } } };
  cards.forEach((c) => (c.hass = hass));
});
