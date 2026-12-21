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

let hass: HomeAssistant = {
  locale: { language: 'en' },
  areas: {
    living_room: { area_id: 'living_room', name: 'Living room', icon: 'mdi:sofa' },
    bedroom: { area_id: 'bedroom', name: 'Bedroom', icon: 'mdi:bed' },
  },
  entities: {},
  devices: {},
  states: Object.fromEntries(
    [
      s('light.ceiling', 'on', { friendly_name: 'Ceiling' }),
      s('light.floor_lamp', 'on', { friendly_name: 'Floor lamp', icon: 'mdi:floor-lamp' }),
      s('media_player.tv', 'playing', { friendly_name: 'TV' }),
      s('fan.air_purifier', 'off', { friendly_name: 'Purifier', icon: 'mdi:air-purifier' }),
      s('sensor.living_temp', '21.5', { device_class: 'temperature', unit_of_measurement: '°C' }),
      s('sensor.living_hum', '44', { device_class: 'humidity', unit_of_measurement: '%' }),
      s('sensor.living_co2', '612', { unit_of_measurement: 'ppm', icon: 'mdi:molecule-co2' }),
      s('binary_sensor.balcony_door', 'on', {
        friendly_name: 'Balcony door',
        device_class: 'door',
        icon: 'mdi:door-open',
      }),
      s('light.bed_left', 'off', { friendly_name: 'Bedside', icon: 'mdi:lamp' }),
      s('light.bedroom', 'off', { friendly_name: 'Ceiling' }),
      s('switch.heater', 'unavailable', { friendly_name: 'Heater', icon: 'mdi:radiator' }),
      s('sensor.bedroom_temp', '18.2', { device_class: 'temperature', unit_of_measurement: '°C' }),
      s('sensor.bedroom_hum', '51', { device_class: 'humidity', unit_of_measurement: '%' }),
    ].map((e) => [e.entity_id, e]),
  ),
};

const configs: RoomCardConfig[] = [
  {
    type: 'custom:room-card-pro',
    area: 'living_room',
    temperature_sensor: 'sensor.living_temp',
    humidity_sensor: 'sensor.living_hum',
    sensors: ['sensor.living_co2'],
    entities: ['light.ceiling', 'light.floor_lamp', 'media_player.tv', 'fan.air_purifier'],
    alerts: ['binary_sensor.balcony_door'],
  },
  {
    type: 'custom:room-card-pro',
    area: 'bedroom',
    color: 'indigo',
    temperature_sensor: 'sensor.bedroom_temp',
    humidity_sensor: 'sensor.bedroom_hum',
    entities: ['light.bedroom', 'light.bed_left', 'switch.heater'],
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
  const { config, action } = (ev as CustomEvent).detail;
  const act = config[`${action}_action`]?.action;
  if (act !== 'toggle' || !config.entity) return;
  const cur = hass.states[config.entity];
  const next = cur.state === 'on' ? 'off' : 'on';
  hass = { ...hass, states: { ...hass.states, [config.entity]: { ...cur, state: next } } };
  cards.forEach((c) => (c.hass = hass));
});
