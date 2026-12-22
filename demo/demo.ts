/**
 * Local preview with a mocked Home Assistant. Not part of the card bundle.
 * Run `npm run dev` and open /demo/.
 */
import * as mdi from '@mdi/js';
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
      this.draw(s.attributes.icon ?? ICONS[s.entity_id.split('.')[0]] ?? 'mdi:circle');
    }
    set hass(_h: unknown) {}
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
const bs = (id: string, cls: string, icon: string, name: string) =>
  s(id, 'on', { device_class: cls, icon, friendly_name: name });

let hass: HomeAssistant = {
  locale: { language: 'en' },
  areas: {
    lounge: { area_id: 'lounge', name: 'Lounge', icon: 'mdi:sofa' },
    kitchen: { area_id: 'kitchen', name: 'Kitchen', icon: 'mdi:silverware-fork-knife' },
    hall: { area_id: 'hall', name: 'Hall', icon: 'mdi:door' },
    bathroom: { area_id: 'bathroom', name: 'Bathroom', icon: 'mdi:shower-head' },
    office: { area_id: 'office', name: 'Office', icon: 'mdi:desk' },
    bedroom: { area_id: 'bedroom', name: 'Bedroom', icon: 'mdi:bed' },
    garden: { area_id: 'garden', name: 'Front Garden', icon: 'mdi:flower' },
    landing: { area_id: 'landing', name: 'Landing', icon: 'mdi:stairs' },
  },
  entities: {},
  devices: {},
  states: Object.fromEntries(
    [
      t('sensor.lounge_t', '18.5'),
      h('sensor.lounge_h', '76'),
      s('light.lounge_ceiling', 'off', { friendly_name: 'Ceiling', icon: 'mdi:ceiling-light' }),
      s('media_player.lounge_tv', 'off', { friendly_name: 'TV', icon: 'mdi:television' }),
      s('light.lounge_lamp', 'on', { friendly_name: 'Lamp', icon: 'mdi:floor-lamp' }),
      bs('binary_sensor.lounge_door', 'door', 'mdi:door-open', 'Door'),
      bs('binary_sensor.lounge_window', 'window', 'mdi:window-open-variant', 'Window'),
      bs('binary_sensor.lounge_motion', 'motion', 'mdi:motion-sensor', 'Motion'),
      t('sensor.kitchen_t', '20'),
      s('light.kitchen_spots', 'off', { friendly_name: 'Spots', icon: 'mdi:light-recessed' }),
      s('light.kitchen_strip', 'off', { friendly_name: 'Strip', icon: 'mdi:led-strip-variant' }),
      s('switch.kitchen_kettle', 'off', { friendly_name: 'Kettle', icon: 'mdi:kettle' }),
      bs('binary_sensor.kitchen_motion', 'motion', 'mdi:motion-sensor', 'Motion'),
      bs('binary_sensor.kitchen_leak', 'moisture', 'mdi:water-alert', 'Leak'),
      t('sensor.hall_t', '17'),
      s('light.hall', 'off', { friendly_name: 'Hall light', icon: 'mdi:ceiling-light' }),
      bs('binary_sensor.hall_motion', 'motion', 'mdi:motion-sensor', 'Motion'),
      t('sensor.bath_t', '20.4'),
      h('sensor.bath_h', '79'),
      s('light.bath', 'off', { friendly_name: 'Ceiling', icon: 'mdi:ceiling-light' }),
      s('fan.bath', 'off', { friendly_name: 'Extractor', icon: 'mdi:fan' }),
      t('sensor.office_t', '19.8'),
      h('sensor.office_h', '66'),
      s('light.office', 'on', { friendly_name: 'Ceiling', icon: 'mdi:ceiling-light' }),
      bs('binary_sensor.office_door', 'door', 'mdi:door-open', 'Door'),
      t('sensor.bed_t', '18.4'),
      h('sensor.bed_h', '65'),
      s('light.bed_ceiling', 'off', { friendly_name: 'Ceiling', icon: 'mdi:ceiling-light' }),
      s('light.bed_lamp', 'off', { friendly_name: 'Bedside', icon: 'mdi:lamp' }),
      s('switch.bed_heater', 'unavailable', { friendly_name: 'Heater', icon: 'mdi:radiator' }),
      bs('binary_sensor.bed_window', 'window', 'mdi:window-open-variant', 'Window'),
      t('sensor.garden_t', '12.5'),
      h('sensor.garden_h', '100'),
      s('sensor.garden_lux', '1', { unit_of_measurement: 'lx' }),
      s('switch.garden_tap', 'off', { friendly_name: 'Tap', icon: 'mdi:water-pump' }),
      bs('binary_sensor.garden_gate', 'opening', 'mdi:gate-open', 'Gate'),
      bs('binary_sensor.garden_motion', 'motion', 'mdi:motion-sensor', 'Motion'),
      t('sensor.landing_t', '20'),
      s('light.landing', 'off', { friendly_name: 'Landing', icon: 'mdi:ceiling-light' }),
      bs('binary_sensor.landing_motion', 'motion', 'mdi:motion-sensor', 'Motion'),
    ].map((e) => [e.entity_id, e]),
  ),
};

const room = (
  area: string,
  color: string,
  sensors: string[],
  entities: string[],
  alerts: string[],
): RoomCardConfig => ({
  type: 'custom:room-card-pro',
  area,
  color,
  temperature_sensor: sensors[0],
  humidity_sensor: sensors[1],
  sensors: sensors.slice(2),
  entities,
  alerts,
});

const configs: RoomCardConfig[] = [
  room(
    'garden',
    'green',
    ['sensor.garden_t', 'sensor.garden_h', 'sensor.garden_lux'],
    ['switch.garden_tap'],
    ['binary_sensor.garden_gate', 'binary_sensor.garden_motion'],
  ),
  room(
    'kitchen',
    'red',
    ['sensor.kitchen_t'],
    ['light.kitchen_spots', 'light.kitchen_strip', 'switch.kitchen_kettle'],
    ['binary_sensor.kitchen_motion', 'binary_sensor.kitchen_leak'],
  ),
  room(
    'lounge',
    'amber',
    ['sensor.lounge_t', 'sensor.lounge_h'],
    ['light.lounge_ceiling', 'media_player.lounge_tv', 'light.lounge_lamp'],
    ['binary_sensor.lounge_door', 'binary_sensor.lounge_window', 'binary_sensor.lounge_motion'],
  ),
  room('hall', 'blue', ['sensor.hall_t'], ['light.hall'], ['binary_sensor.hall_motion']),
  room('bathroom', 'blue', ['sensor.bath_t', 'sensor.bath_h'], ['light.bath', 'fan.bath'], []),
  room(
    'office',
    'grey',
    ['sensor.office_t', 'sensor.office_h'],
    ['light.office'],
    ['binary_sensor.office_door'],
  ),
  room(
    'bedroom',
    'purple',
    ['sensor.bed_t', 'sensor.bed_h'],
    ['light.bed_ceiling', 'light.bed_lamp', 'switch.bed_heater'],
    ['binary_sensor.bed_window'],
  ),
  room(
    'landing',
    'blue',
    ['sensor.landing_t'],
    ['light.landing'],
    ['binary_sensor.landing_motion'],
  ),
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
  const { config, action } = (ev as CustomEvent).detail;
  const act = config[`${action}_action`]?.action;
  if (act !== 'toggle' || !config.entity) return;
  const cur = hass.states[config.entity];
  const next = cur.state === 'on' ? 'off' : 'on';
  hass = { ...hass, states: { ...hass.states, [config.entity]: { ...cur, state: next } } };
  cards.forEach((c) => (c.hass = hass));
});
