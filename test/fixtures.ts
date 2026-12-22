import type { Mock } from 'vitest';
import type { HassEntity, HomeAssistant } from '../src/types';

export function entity(
  entity_id: string,
  state: string,
  attributes: HassEntity['attributes'] = {},
): HassEntity {
  return {
    entity_id,
    state,
    attributes,
    last_changed: '2026-12-21T00:00:00Z',
    last_updated: '2026-12-21T00:00:00Z',
  };
}

export function makeHass(overrides: Partial<HomeAssistant> = {}): HomeAssistant {
  const states: Record<string, HassEntity> = {};
  for (const e of [
    entity('light.ceiling', 'on', { friendly_name: 'Ceiling' }),
    entity('light.lamp', 'off', { friendly_name: 'Floor lamp' }),
    entity('media_player.tv', 'playing', { friendly_name: 'TV' }),
    entity('switch.fan', 'unavailable', { friendly_name: 'Fan plug' }),
    entity('sensor.temp', '21.5', {
      friendly_name: 'Temperature',
      device_class: 'temperature',
      unit_of_measurement: '°C',
    }),
    entity('sensor.hum', '45', {
      friendly_name: 'Humidity',
      device_class: 'humidity',
      unit_of_measurement: '%',
    }),
    entity('sensor.co2', '612', { friendly_name: 'CO2', unit_of_measurement: 'ppm' }),
    entity('binary_sensor.window', 'on', { friendly_name: 'Window', device_class: 'window' }),
    entity('binary_sensor.motion', 'off', { friendly_name: 'Motion', device_class: 'motion' }),
    entity('binary_sensor.update', 'on', { friendly_name: 'Update' }),
    entity('light.kitchen', 'on', { friendly_name: 'Kitchen' }),
    entity('lock.front', 'locked', { friendly_name: 'Front door' }),
    entity('lock.back', 'unlocked', { friendly_name: 'Back door' }),
    entity('sensor.battery', '80', { device_class: 'battery' }),
  ]) {
    states[e.entity_id] = e;
  }
  return {
    states,
    areas: {
      living_room: { area_id: 'living_room', name: 'Living room', icon: 'mdi:sofa' },
      kitchen: { area_id: 'kitchen', name: 'Kitchen', icon: null },
    },
    devices: {
      dev_tv: { id: 'dev_tv', area_id: 'living_room' },
      dev_sensor: { id: 'dev_sensor', area_id: 'living_room' },
    },
    entities: {
      'light.ceiling': { entity_id: 'light.ceiling', area_id: 'living_room' },
      'light.lamp': { entity_id: 'light.lamp', area_id: 'living_room' },
      'media_player.tv': { entity_id: 'media_player.tv', device_id: 'dev_tv' },
      'switch.fan': { entity_id: 'switch.fan', area_id: 'living_room', hidden: true },
      'sensor.temp': { entity_id: 'sensor.temp', device_id: 'dev_sensor' },
      'sensor.hum': { entity_id: 'sensor.hum', device_id: 'dev_sensor' },
      'sensor.battery': {
        entity_id: 'sensor.battery',
        device_id: 'dev_sensor',
        entity_category: 'diagnostic',
      },
      'binary_sensor.window': { entity_id: 'binary_sensor.window', area_id: 'living_room' },
      'binary_sensor.motion': { entity_id: 'binary_sensor.motion', area_id: 'living_room' },
      'binary_sensor.update': { entity_id: 'binary_sensor.update', area_id: 'living_room' },
      'light.kitchen': { entity_id: 'light.kitchen', area_id: 'kitchen' },
      'light.ghost': { entity_id: 'light.ghost', area_id: 'living_room' },
    },
    locale: { language: 'en' },
    ...overrides,
  };
}

/** An entity's state object; fails the test if the fixture has no such entity. */
export function stateOf(hass: HomeAssistant, id: string): HassEntity {
  const stateObj = hass.states[id];
  if (!stateObj) throw new Error(`No fixture entity ${id}`);
  return stateObj;
}

/** Item `i` of a list; fails the test if there is none. */
export function at<T>(list: readonly T[], i: number): T {
  const item = list[i];
  if (item === undefined) throw new Error(`Nothing at index ${i} (length ${list.length})`);
  return item;
}

/** Returns a copy of hass with one entity's state replaced. */
export function withState(hass: HomeAssistant, id: string, state: string): HomeAssistant {
  return {
    ...hass,
    states: { ...hass.states, [id]: { ...stateOf(hass, id), state } },
  };
}

/** The detail of the event a vi.fn() listener got on call `n`. */
export function eventDetail(listener: Mock<(ev: Event) => void>, n = 0): unknown {
  const call = listener.mock.calls[n];
  if (!call) throw new Error(`Listener was not called ${n + 1} times`);
  return (call[0] as CustomEvent).detail;
}
