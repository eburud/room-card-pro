import { describe, expect, it } from 'vitest';
import {
  ConfigError,
  alertRingPositions,
  stateColor,
  visibleAlerts,
  visibleButtons,
  areaEntityIds,
  computeDomain,
  entityIdList,
  entityName,
  formatState,
  hasRelevantChange,
  isActive,
  groupCount,
  memberIds,
  shownMember,
  alertHighlighted,
  buttonHighlighted,
  isAlertOn,
  alertLook,
  isToggleable,
  isUnavailable,
  mergeEntityList,
  normalizeEntity,
  resolveColor,
  resolveRoom,
  trackedEntityIds,
  validateConfig,
  sensorIcon,
  sensorTitle,
  sensorValue,
  visibleSensorIds,
  visibleSensors,
  withDefaultActions,
} from '../src/helpers';
import { at, entity, makeHass, stateOf, withState } from './fixtures';

describe('validateConfig', () => {
  it('accepts an area-only config', () => {
    expect(validateConfig({ type: 'custom:room-card-pro', area: 'living_room' })).toBeTruthy();
  });

  it.each([
    [null, 'Invalid configuration'],
    ['nope', 'Invalid configuration'],
    [{ type: 'x' }, "Set at least one of 'area', 'name' or 'entities'"],
    [{ type: 'x', name: 'A', temperature_sensor: 'bad' }, "'temperature_sensor' must be an entity"],
    [
      { type: 'x', name: 'A', humidity_sensor: 3 },
      "'humidity_sensor' must be an entity id or a list",
    ],
    [{ type: 'x', name: 'A', co2_sensor: [] }, "'co2_sensor' must be an entity id or a list"],
    [{ type: 'x', name: 'A', co2_sensor: ['sensor.a', 'B'] }, "'co2_sensor' must be an entity"],
    [{ type: 'x', name: 'A', co2_aggregate: 'median' }, "'co2_aggregate' must be avg, min or max"],
    [{ type: 'x', name: 'A', entities: 'light.a' }, "'entities' must be a list"],
    [{ type: 'x', name: 'A', entities: ['light.a', 'Bad'] }, "'entities[1]'"],
    [{ type: 'x', name: 'A', alerts: [{ name: 'x' }] }, "'alerts[0]'"],
    [{ type: 'x', name: 'A', sensors: [null] }, "'sensors[0]'"],
    [
      {
        type: 'x',
        name: 'A',
        alerts: ['binary_sensor.a', { entity: 'binary_sensor.b', severity: 'red' }],
      },
      "'alerts[1].severity' must be error, warning, info or none",
    ],
    [
      { type: 'x', name: 'A', alerts: [{ entity: 'binary_sensor.b', active: 'red' }] },
      "'alerts[0].active' takes icon and color as text and pulse as true or false",
    ],
    [
      { type: 'x', name: 'A', alerts: [{ entity: 'binary_sensor.b', active: [] }] },
      "'alerts[0].active' takes",
    ],
    [
      { type: 'x', name: 'A', alerts: [{ entity: 'binary_sensor.b', active: { pulse: 'yes' } }] },
      "'alerts[0].active' takes",
    ],
    [
      { type: 'x', name: 'A', alerts: [{ entity: 'binary_sensor.b', active: { icon: 3 } }] },
      "'alerts[0].active' takes",
    ],
    [
      { type: 'x', name: 'A', alerts: [{ entity: 'binary_sensor.b', active: { color: false } }] },
      "'alerts[0].active' takes",
    ],
    [
      { type: 'x', name: 'A', alerts: [{ entity: 'binary_sensor.b', show: 'sometimes' }] },
      "'alerts[0].show' must be always, active or inactive",
    ],
    [
      { type: 'x', name: 'A', entities: [{ entity: 'light.a', show: 'never' }] },
      "'entities[0].show' must be always, active or inactive",
    ],
    [
      { type: 'x', name: 'A', alerts: [{ group: [] }] },
      "'alerts[0].group' must be a list of entity ids, without 'entity'",
    ],
    [
      { type: 'x', name: 'A', entities: [{ group: ['light.a', 'nope'] }] },
      "'entities[0].group' must be a list of entity ids, without 'entity'",
    ],
    [
      { type: 'x', name: 'A', entities: [{ entity: 'light.a', group: ['light.b'] }] },
      "'entities[0].group' must be a list of entity ids, without 'entity'",
    ],
    [
      { type: 'x', name: 'A', alerts: [{ group: 'lock.a' }] },
      "'alerts[0].group' must be a list of entity ids, without 'entity'",
    ],
    [
      { type: 'x', name: 'A', sensors: [{ group: ['sensor.a'] }] },
      "'sensors[0]' is not a valid entity id",
    ],
    [
      { type: 'x', name: 'A', alerts: [{ entity: 'binary_sensor.b', invert: 'yes' }] },
      "'alerts[0].invert' must be true or false",
    ],
    [
      { type: 'x', name: 'A', sensors: ['sensor.a', { entity: 'sensor.b', show_icon: 'yes' }] },
      "'sensors[1].show_icon' must be true or false",
    ],
  ])('rejects %j', (config, message) => {
    expect(() => validateConfig(config)).toThrow(message);
  });

  it('translates errors into the dashboard language', () => {
    document.documentElement.lang = 'nb';
    try {
      expect(() => validateConfig({ type: 'x' })).toThrow(
        "Angi minst én av 'area', 'name' eller 'entities'",
      );
      document.documentElement.lang = 'sv-SE';
      expect(() => validateConfig({ type: 'x', name: 'A', entities: 'light.a' })).toThrow(
        "'entities' måste vara en lista",
      );
    } finally {
      document.documentElement.lang = '';
    }
    expect(() => validateConfig(null)).toThrow(ConfigError);
    expect(() => validateConfig(null)).toThrow(
      expect.objectContaining({ name: 'ConfigError', message: 'Invalid configuration' }),
    );
  });

  it('accepts entity objects', () => {
    expect(() =>
      validateConfig({ type: 'x', entities: [{ entity: 'light.a', name: 'A' }] }),
    ).not.toThrow();
  });
});

describe('entity helpers', () => {
  it('computes domains', () => {
    expect(computeDomain('light.ceiling')).toBe('light');
  });

  it('normalizes entity configs without mutating', () => {
    const obj = { entity: 'light.a', name: 'A' };
    expect(normalizeEntity('light.a')).toEqual({ entity: 'light.a' });
    expect(normalizeEntity(obj)).not.toBe(obj);
  });

  it('classifies states', () => {
    expect(isActive(entity('light.a', 'on'))).toBe(true);
    expect(isActive(entity('cover.a', 'closed'))).toBe(false);
    expect(isActive(undefined)).toBe(false);
    expect(isUnavailable(entity('light.a', 'unknown'))).toBe(true);
    expect(isUnavailable(undefined)).toBe(true);
    expect(isUnavailable(entity('light.a', 'off'))).toBe(false);
    expect(isToggleable('light.a')).toBe(true);
    expect(isToggleable('media_player.a')).toBe(false);
  });

  it('names entities by config, friendly name or id', () => {
    const hass = makeHass();
    expect(entityName(hass, { entity: 'light.ceiling', name: 'Roof' })).toBe('Roof');
    expect(entityName(hass, { entity: 'light.ceiling' })).toBe('Ceiling');
    expect(entityName(hass, { entity: 'light.nope' })).toBe('light.nope');
  });

  it('formats state with HA formatter or unit fallback', () => {
    const hass = makeHass();
    expect(formatState(hass, stateOf(hass, 'sensor.temp'))).toBe('21.5 °C');
    expect(formatState(hass, stateOf(hass, 'light.ceiling'))).toBe('on');
    const fmt = makeHass({ formatEntityState: (s) => `F:${s.state}` });
    expect(formatState(fmt, stateOf(fmt, 'sensor.temp'))).toBe('F:21.5');
  });

  it('adds default actions per domain', () => {
    expect(withDefaultActions({ entity: 'light.a' })).toMatchObject({
      tap_action: { action: 'toggle' },
      hold_action: { action: 'more-info' },
    });
    expect(withDefaultActions({ entity: 'media_player.a' }).tap_action).toEqual({
      action: 'more-info',
    });
    expect(
      withDefaultActions({ entity: 'light.a', tap_action: { action: 'none' } }).tap_action,
    ).toEqual({ action: 'none' });
  });
});

describe('areaEntityIds', () => {
  it('includes direct and device-assigned entities, skipping hidden, diagnostic and missing', () => {
    expect(areaEntityIds(makeHass(), 'living_room')).toEqual([
      'binary_sensor.motion',
      'binary_sensor.update',
      'binary_sensor.window',
      'light.ceiling',
      'light.lamp',
      'media_player.tv',
      'sensor.hum',
      'sensor.temp',
    ]);
  });

  it('handles missing registries', () => {
    expect(areaEntityIds(makeHass({ entities: undefined, devices: undefined }), 'x')).toEqual([]);
  });
});

describe('resolveRoom', () => {
  it('discovers everything from an area', () => {
    const room = resolveRoom(makeHass(), { type: 'x', area: 'living_room' });
    expect(room).toEqual({
      name: 'Living room',
      icon: 'mdi:sofa',
      climate: [
        { kind: 'temperature', ids: ['sensor.temp'], aggregate: 'avg' },
        { kind: 'humidity', ids: ['sensor.hum'], aggregate: 'avg' },
      ],
      sensors: [],
      sensorIcons: false,
      entities: [
        { entity: 'light.ceiling' },
        { entity: 'light.lamp' },
        { entity: 'media_player.tv' },
      ],
      alerts: [{ entity: 'binary_sensor.motion' }, { entity: 'binary_sensor.window' }],
    });
  });

  it('prefers explicit config over discovery', () => {
    const room = resolveRoom(makeHass(), {
      type: 'x',
      area: 'living_room',
      name: 'Lounge',
      icon: 'mdi:tv',
      temperature_sensor: 'sensor.co2',
      humidity_sensor: 'sensor.co2',
      entities: ['light.lamp'],
      alerts: [{ entity: 'binary_sensor.window', icon: 'mdi:window-open' }],
      sensors: ['sensor.co2'],
    });
    expect(room).toMatchObject({
      name: 'Lounge',
      icon: 'mdi:tv',
      climate: [
        { kind: 'temperature', ids: ['sensor.co2'] },
        { kind: 'humidity', ids: ['sensor.co2'] },
      ],
      entities: [{ entity: 'light.lamp' }],
      alerts: [{ entity: 'binary_sensor.window', icon: 'mdi:window-open' }],
      sensors: [{ entity: 'sensor.co2' }],
    });
  });

  it('turns devices, sensors and alerts from the area off separately', () => {
    const hass = makeHass();
    const area = { type: 'x', area: 'living_room' };
    const full = resolveRoom(hass, area);
    expect(full.entities.length).toBeGreaterThan(0);
    expect(full.alerts.length).toBeGreaterThan(0);
    expect(full.climate[0]).toEqual({
      kind: 'temperature',
      ids: ['sensor.temp'],
      aggregate: 'avg',
    });

    const noDevices = resolveRoom(hass, { ...area, auto_devices: false });
    expect(noDevices).toMatchObject({
      entities: [],
      alerts: full.alerts,
      climate: full.climate,
    });
    const noSensors = resolveRoom(hass, { ...area, auto_sensors: false });
    expect(noSensors).toMatchObject({
      entities: full.entities,
      alerts: full.alerts,
      climate: [],
    });
    const noAlerts = resolveRoom(hass, { ...area, auto_alerts: false });
    expect(noAlerts).toMatchObject({
      entities: full.entities,
      alerts: [],
      climate: full.climate,
    });
    const none = resolveRoom(hass, {
      ...area,
      auto_devices: false,
      auto_sensors: false,
      auto_alerts: false,
    });
    expect(none).toMatchObject({ entities: [], alerts: [], climate: [] });
  });

  it('falls back to area id, then default icon', () => {
    expect(resolveRoom(makeHass(), { type: 'x', area: 'kitchen' })).toMatchObject({
      name: 'Kitchen',
      icon: 'mdi:home',
    });
    expect(resolveRoom(makeHass({ areas: undefined }), { type: 'x', area: 'attic' }).name).toBe(
      'attic',
    );
    expect(resolveRoom(makeHass(), { type: 'x', name: 'Solo' }).name).toBe('Solo');
    expect(resolveRoom(makeHass(), { type: 'x', entities: ['light.a'] }).name).toBe('');
  });
});

describe('change tracking', () => {
  const hass = makeHass();
  const room = resolveRoom(hass, { type: 'x', area: 'living_room', sensors: ['sensor.temp'] });
  const ids = trackedEntityIds(room);

  it('lists each tracked id once', () => {
    expect(ids.filter((id) => id === 'sensor.temp')).toHaveLength(1);
    expect(ids).toContain('binary_sensor.window');
  });

  it('detects only relevant changes', () => {
    expect(hasRelevantChange(undefined, hass, ids)).toBe(true);
    expect(hasRelevantChange(hass, { ...hass }, ids)).toBe(false);
    expect(hasRelevantChange(hass, withState(hass, 'light.kitchen', 'off'), ids)).toBe(false);
    expect(hasRelevantChange(hass, withState(hass, 'light.lamp', 'on'), ids)).toBe(true);
    expect(hasRelevantChange(hass, { ...hass, locale: { language: 'nb' } }, ids)).toBe(true);
    expect(hasRelevantChange(hass, { ...hass, areas: {} }, ids)).toBe(true);
    expect(hasRelevantChange(hass, { ...hass, devices: {} }, ids)).toBe(true);
  });
});

describe('resolveColor', () => {
  it('maps named, raw and empty colors', () => {
    expect(resolveColor(undefined)).toBeUndefined();
    expect(resolveColor('state')).toBeUndefined();
    expect(resolveColor('none')).toBeUndefined();
    expect(resolveColor('deep-purple')).toBe('var(--deep-purple-color)');
    expect(resolveColor('#123456')).toBe('#123456');
  });
});

describe('groups', () => {
  const locks = { entity: 'lock.front', group: ['lock.front', 'lock.back'] };

  it('accepts groups in devices and alerts', () => {
    expect(
      validateConfig({
        type: 'x',
        name: 'A',
        entities: [{ group: ['light.a', 'light.b'] }],
        alerts: [{ group: ['lock.a'], name: 'Locks' }],
      }),
    ).toBeTruthy();
  });

  it('uses the first member as the entity', () => {
    expect(normalizeEntity({ group: ['lock.b', 'lock.a'] })).toEqual({
      entity: 'lock.b',
      group: ['lock.b', 'lock.a'],
    });
    expect(memberIds({ entity: 'light.a' })).toEqual(['light.a']);
    // Validation rejects an item with neither; normalizing still gives a string.
    expect(normalizeEntity({}).entity).toBe('');
  });

  it('shows a member that is on, and counts them', () => {
    const hass = makeHass();
    // front is locked, back is unlocked.
    expect(shownMember(hass, locks, 'alert')?.entity_id).toBe('lock.back');
    expect(groupCount(hass, locks, 'alert')).toEqual({ on: 1, total: 2 });
    const lights = { entity: 'light.lamp', group: ['light.lamp', 'light.ceiling'] };
    expect(shownMember(hass, lights, 'button')?.entity_id).toBe('light.ceiling');
    expect(groupCount(hass, lights, 'button')).toEqual({ on: 1, total: 2 });
  });

  it('shows an erroring member first, then the first available one', () => {
    const hass = withState(makeHass(), 'lock.front', 'jammed');
    expect(
      shownMember(hass, { ...locks, group: ['lock.back', 'lock.front'] }, 'alert')?.state,
    ).toBe('jammed');
    const off = { entity: 'switch.fan', group: ['switch.fan', 'light.lamp', 'light.gone'] };
    expect(shownMember(hass, off, 'button')?.entity_id).toBe('light.lamp');
    const gone = { entity: 'light.gone', group: ['light.gone', 'switch.fan'] };
    expect(shownMember(hass, gone, 'button')?.entity_id).toBe('switch.fan');
    expect(shownMember(hass, { entity: 'light.x', group: ['light.x'] }, 'button')).toBeUndefined();
  });

  it('is on while any member is on, and follows invert per member', () => {
    const hass = makeHass();
    expect(visibleAlerts(hass, [{ ...locks, show: 'active' }]).map((a) => a.entity)).toEqual([
      'lock.front',
    ]);
    const locked = withState(hass, 'lock.back', 'locked');
    expect(visibleAlerts(locked, [{ ...locks, show: 'active' }])).toEqual([]);
    expect(visibleAlerts(locked, [{ ...locks, show: 'active', invert: true }])).toHaveLength(1);
  });

  it('names a group after its members and tracks them all', () => {
    const hass = makeHass();
    expect(entityName(hass, { entity: 'lock.front', group: ['lock.front', 'lock.x'] })).toBe(
      'Front door, lock.x',
    );
    const room = resolveRoom(hass, {
      type: 'x',
      name: 'A',
      alerts: [{ group: ['lock.a', 'lock.b'] }],
    });
    expect(trackedEntityIds(room)).toEqual(expect.arrayContaining(['lock.a', 'lock.b']));
  });

  it('toggles a group by default only when every member toggles', () => {
    const lights = { entity: 'light.a', group: ['light.a', 'switch.b'] };
    expect(withDefaultActions(lights).tap_action).toEqual({ action: 'toggle' });
    expect(withDefaultActions(locks).tap_action).toEqual({ action: 'more-info' });
  });

  it('lists a group in the editor as its first member', () => {
    const group = { group: ['light.b', 'light.c'] };
    const existing = ['light.a', group, 'light.d'];
    expect(entityIdList(existing)).toEqual(['light.a', 'light.b', 'light.d']);
    expect(mergeEntityList(existing, ['light.d', 'light.b', 'light.e'])).toEqual([
      'light.d',
      group,
      'light.e',
    ]);
  });
});

describe('editor list merging', () => {
  it('keeps per-entity options for remaining ids', () => {
    const existing = [{ entity: 'light.a', name: 'A' }, 'light.b'];
    expect(mergeEntityList(existing, ['light.b', 'light.a', 'light.c'])).toEqual([
      'light.b',
      { entity: 'light.a', name: 'A' },
      'light.c',
    ]);
    expect(mergeEntityList(undefined, ['light.c'])).toEqual(['light.c']);
    expect(mergeEntityList(existing, [])).toBeUndefined();
    expect(mergeEntityList(existing, undefined)).toBeUndefined();
  });

  it('flattens to ids', () => {
    expect(entityIdList([{ entity: 'light.a' }, 'light.b'])).toEqual(['light.a', 'light.b']);
    expect(entityIdList(undefined)).toBeUndefined();
  });
});

describe('layout limits', () => {
  it('accepts more devices, alerts and sensors than the card shows', () => {
    expect(() =>
      validateConfig({
        type: 'x',
        name: 'A',
        entities: ['light.a', 'light.b', 'light.c', 'light.d', 'light.e'],
        temperature_sensor: 'sensor.t',
        humidity_sensor: 'sensor.h',
        sensors: ['sensor.a', 'sensor.b', 'sensor.c', 'sensor.d', 'sensor.e'],
        alerts: Array.from({ length: 7 }, (_, i) => `binary_sensor.a${i}`),
      }),
    ).not.toThrow();
  });

  it('adds at most four devices from an area', () => {
    const hass = makeHass();
    for (const n of ['a', 'b', 'c']) {
      hass.states[`light.extra_${n}`] = entity(`light.extra_${n}`, 'off');
      hass.entities![`light.extra_${n}`] = {
        entity_id: `light.extra_${n}`,
        area_id: 'living_room',
      };
    }
    expect(resolveRoom(hass, { type: 'x', area: 'living_room' }).entities).toHaveLength(4);
  });

  it('shows at most six existing sensors, temperature and humidity first', () => {
    const hass = makeHass();
    const room = resolveRoom(hass, {
      type: 'x',
      area: 'living_room',
      sensors: [
        'sensor.gone',
        'sensor.co2',
        'sensor.battery',
        'light.lamp',
        'switch.fan',
        'light.ceiling',
      ],
    });
    expect(visibleSensorIds(hass, room)).toEqual([
      'sensor.temp',
      'sensor.hum',
      'sensor.co2',
      'sensor.battery',
      'light.lamp',
      'switch.fan',
    ]);
  });

  it('puts alerts shown only while on first, then those shown always', () => {
    const hass = makeHass();
    // window is on, motion is off.
    const alerts = [
      { entity: 'binary_sensor.window', show: 'active' as const },
      { entity: 'binary_sensor.motion', show: 'active' as const },
      { entity: 'binary_sensor.update' },
      { entity: 'binary_sensor.motion', show: 'always' as const },
    ];
    expect(visibleAlerts(hass, alerts).map((a) => [a.entity, a.show])).toEqual([
      ['binary_sensor.window', 'active'],
      ['binary_sensor.update', undefined],
      ['binary_sensor.motion', 'always'],
    ]);
    // With too many, the last alert shown always gives way to the one that is on.
    const many = Array.from({ length: 6 }, (_, i) => ({ entity: `binary_sensor.always_${i}` }));
    expect(visibleAlerts(hass, [...many, at(alerts, 0)]).map((a) => a.entity)).toEqual([
      'binary_sensor.window',
      ...many.slice(0, 5).map((a) => a.entity),
    ]);
  });

  it('puts devices shown only while on first, then buttons shown always', () => {
    const hass = makeHass();
    // ceiling is on, lamp is off, tv is playing, fan is unavailable.
    const entities = [
      { entity: 'media_player.tv', show: 'active' as const },
      { entity: 'light.lamp', show: 'active' as const },
      { entity: 'switch.fan', show: 'active' as const },
      { entity: 'light.ceiling' },
    ];
    expect(visibleButtons(hass, entities).map((e) => e.entity)).toEqual([
      'media_player.tv',
      'light.ceiling',
    ]);
  });

  it('puts alerts and devices shown only while off first while they are off', () => {
    const hass = makeHass();
    // window is on, motion is off; ceiling is on, lamp is off, fan is unavailable.
    const alerts = [
      { entity: 'binary_sensor.update' },
      { entity: 'binary_sensor.window', show: 'inactive' as const },
      { entity: 'binary_sensor.motion', show: 'inactive' as const },
    ];
    expect(visibleAlerts(hass, alerts).map((a) => a.entity)).toEqual([
      'binary_sensor.motion',
      'binary_sensor.update',
    ]);
    const entities = [
      'light.ceiling',
      { entity: 'light.ceiling', show: 'inactive' as const },
      { entity: 'light.lamp', show: 'active' as const },
      { entity: 'switch.fan', show: 'inactive' as const },
      { entity: 'light.lamp', show: 'inactive' as const },
    ].map((e) => (typeof e === 'string' ? { entity: e } : e));
    // Shown while off (fan, lamp) come first in list order, then the one shown always.
    expect(visibleButtons(hass, entities).map((e) => [e.entity, e.show])).toEqual([
      ['switch.fan', 'inactive'],
      ['light.lamp', 'inactive'],
      ['light.ceiling', undefined],
    ]);
  });

  it.each([
    ['lock.x', 'locked', false],
    ['lock.x', 'locking', false],
    ['lock.x', 'unlocked', true],
    ['lock.x', 'unlocking', true],
    ['lock.x', 'open', true],
    ['lock.x', 'opening', true],
    ['lock.x', 'jammed', true],
    ['lock.x', 'unavailable', false],
    ['binary_sensor.x', 'on', true],
    ['binary_sensor.x', 'off', false],
  ])('treats %s in state %s as on: %s', (id, state, on) => {
    expect(isAlertOn(entity(id, state))).toBe(on);
  });

  it('swaps the highlight with invert, but never highlights unavailable items', () => {
    const on = entity('binary_sensor.x', 'on');
    const off = entity('binary_sensor.x', 'off');
    const gone = entity('binary_sensor.x', 'unavailable');
    const inverted = { entity: 'binary_sensor.x', invert: true };
    expect(alertHighlighted(inverted, off)).toBe(true);
    expect(alertHighlighted(inverted, on)).toBe(false);
    expect(alertHighlighted(inverted, gone)).toBe(false);
    expect(alertHighlighted(inverted, undefined)).toBe(false);
    expect(alertHighlighted({ entity: 'binary_sensor.x' }, on)).toBe(true);
    const lamp = { entity: 'light.x', invert: true };
    expect(buttonHighlighted(lamp, entity('light.x', 'off'))).toBe(true);
    expect(buttonHighlighted(lamp, entity('light.x', 'on'))).toBe(false);
    expect(buttonHighlighted(lamp, entity('light.x', 'unavailable'))).toBe(false);
  });

  it('shows inverted items with show: active while they are off', () => {
    const hass = makeHass();
    // window is on, motion is off; ceiling is on, lamp is off.
    const alerts = [
      { entity: 'binary_sensor.window', invert: true, show: 'active' as const },
      { entity: 'binary_sensor.motion', invert: true, show: 'active' as const },
    ];
    expect(visibleAlerts(hass, alerts).map((a) => a.entity)).toEqual(['binary_sensor.motion']);
    const entities = [
      { entity: 'light.ceiling', invert: true, show: 'inactive' as const },
      { entity: 'light.lamp', invert: true, show: 'inactive' as const },
    ];
    expect(visibleButtons(hass, entities).map((e) => e.entity)).toEqual(['light.ceiling']);
  });

  it('is not on for a missing alert entity', () => {
    expect(isAlertOn(undefined)).toBe(false);
  });

  it('makes a jammed lock red and pulsing unless active says otherwise', () => {
    const jammed = entity('lock.x', 'jammed');
    const unlocked = entity('lock.x', 'unlocked');
    expect(alertLook({ entity: 'lock.x' }, jammed)).toEqual({
      icon: undefined,
      color: 'var(--rcp-alert)',
      pulse: true,
    });
    expect(alertLook({ entity: 'lock.x' }, unlocked)).toEqual({
      icon: undefined,
      color: undefined,
      pulse: false,
    });
    // A deprecated severity still works, and active wins over it.
    expect(alertLook({ entity: 'lock.x', severity: 'info' }, jammed).color).toBe(
      'var(--blue-color)',
    );
    expect(alertLook({ entity: 'lock.x', severity: 'error' }, unlocked)).toMatchObject({
      color: 'var(--red-color)',
      pulse: true,
    });
    const own = { entity: 'lock.x', severity: 'error' as const };
    expect(
      alertLook(
        { ...own, active: { icon: 'mdi:lock-alert', color: '#123456', pulse: false } },
        jammed,
      ),
    ).toEqual({ icon: 'mdi:lock-alert', color: '#123456', pulse: false });
    expect(alertLook({ entity: 'lock.x', active: { color: 'card' } }, jammed)).toMatchObject({
      color: undefined,
      pulse: true,
    });
  });

  it("uses the theme's lock color for the lock's state", () => {
    expect(stateColor(entity('lock.x', 'jammed'))).toBe(
      'var(--state-lock-jammed-color, var(--rcp-accent))',
    );
  });

  it('shows a lock alert with show: active only while it is not locked', () => {
    const hass = makeHass();
    const alerts = [
      { entity: 'lock.front', show: 'active' as const },
      { entity: 'lock.back', show: 'active' as const },
    ];
    expect(visibleAlerts(hass, alerts).map((a) => a.entity)).toEqual(['lock.back']);
  });

  it('uses the generic active color for a none alert without a device class', () => {
    expect(stateColor(undefined)).toBe(
      'var(--state-binary_sensor-active-color, var(--rcp-accent))',
    );
  });

  it('shows sensor icons per sensor, from its icon or from the card', () => {
    const hass = makeHass();
    const sensors = [
      'sensor.co2',
      { entity: 'sensor.hum', icon: 'mdi:water' },
      { entity: 'sensor.battery', show_icon: true },
      { entity: 'sensor.temp', icon: 'mdi:thermometer', show_icon: false },
    ];
    const room = resolveRoom(hass, { type: 'x', area: 'living_room', sensors });
    expect(sensorIcon(room, 'sensor.co2')).toBeUndefined();
    expect(sensorIcon(room, 'sensor.hum')).toBe('mdi:water');
    expect(sensorIcon(room, 'sensor.battery')).toBe('');
    expect(sensorIcon(room, 'sensor.temp')).toBeUndefined();
    const all = resolveRoom(hass, { type: 'x', area: 'living_room', sensors, sensor_icons: true });
    expect(sensorIcon(all, 'sensor.co2')).toBe('');
    expect(sensorIcon(all, 'sensor.temp')).toBeUndefined();
    // A temperature sensor that is not in the list follows the card.
    const plain = resolveRoom(hass, { type: 'x', area: 'living_room' });
    expect(sensorIcon(plain, 'sensor.temp')).toBeUndefined();
    const icons = resolveRoom(hass, { type: 'x', area: 'living_room', sensor_icons: true });
    expect(sensorIcon(icons, 'sensor.temp')).toBe('');
  });

  it('finds a CO2 sensor in the area and takes several sensors of a kind', () => {
    const hass = makeHass();
    hass.states['sensor.air'] = entity('sensor.air', '700', {
      device_class: 'carbon_dioxide',
      unit_of_measurement: 'ppm',
    });
    hass.entities!['sensor.air'] = { entity_id: 'sensor.air', area_id: 'living_room' };
    const room = resolveRoom(hass, { type: 'x', area: 'living_room' });
    expect(room.climate.map((c) => c.ids)).toEqual([
      ['sensor.temp'],
      ['sensor.hum'],
      ['sensor.air'],
    ]);
    expect(visibleSensorIds(hass, room)).toEqual(['sensor.temp', 'sensor.hum', 'sensor.air']);

    const several = resolveRoom(hass, {
      type: 'x',
      area: 'living_room',
      temperature_sensor: ['sensor.temp', 'sensor.co2'],
      temperature_aggregate: 'max',
      co2_sensor: 'sensor.co2',
    });
    expect(several.climate).toEqual([
      { kind: 'temperature', ids: ['sensor.temp', 'sensor.co2'], aggregate: 'max' },
      { kind: 'humidity', ids: ['sensor.hum'], aggregate: 'avg' },
      { kind: 'co2', ids: ['sensor.co2'], aggregate: 'avg' },
    ]);
  });

  it('combines several sensors into their average, lowest or highest value', () => {
    const hass = makeHass();
    const add = (id: string, state: string) => {
      hass.states[id] = entity(id, state, { friendly_name: id, unit_of_measurement: '°C' });
    };
    add('sensor.a', '21.2');
    add('sensor.b', '20.16');
    add('sensor.c', 'unavailable');
    add('sensor.d', 'warm');
    const ids = ['sensor.a', 'sensor.b', 'sensor.c', 'sensor.d', 'sensor.gone'];
    const item = (aggregate: 'avg' | 'min' | 'max') => ({ id: 'sensor.a', ids, aggregate });
    expect(sensorValue(hass, item('avg'))).toBe('20.68 °C');
    expect(sensorValue(hass, item('min'))).toBe('20.16 °C');
    expect(sensorValue(hass, item('max'))).toBe('21.2 °C');
    expect(sensorTitle(hass, item('max'))).toBe(
      'Highest: sensor.a, sensor.b, sensor.c, sensor.d, sensor.gone',
    );
    // Nothing numeric, or nothing available: no value.
    expect(sensorValue(hass, { ...item('avg'), ids: ['sensor.c', 'sensor.d'] })).toBeUndefined();
    expect(sensorValue(hass, { ...item('avg'), ids: ['sensor.c', 'sensor.gone'] })).toBeUndefined();
    // One sensor is shown as it is.
    expect(sensorValue(hass, { ...item('avg'), ids: ['sensor.d'] })).toBe('warm °C');
    expect(sensorTitle(hass, { ...item('avg'), ids: ['sensor.a'] })).toBe('sensor.a');
    // Whole numbers average to a whole number.
    add('sensor.e', '20');
    add('sensor.f', '23');
    expect(sensorValue(hass, { ...item('avg'), ids: ['sensor.e', 'sensor.f'] })).toBe('22 °C');
  });

  it('puts a group of climate sensors where one of them is listed', () => {
    const hass = makeHass();
    const room = resolveRoom(hass, {
      type: 'x',
      area: 'living_room',
      temperature_sensor: ['sensor.temp', 'sensor.battery', 'sensor.gone'],
      sensors: ['sensor.co2', 'sensor.battery', 'sensor.temp', 'sensor.co2'],
    });
    expect(visibleSensors(hass, room)).toEqual([
      { id: 'sensor.hum', ids: ['sensor.hum'], aggregate: 'avg' },
      { id: 'sensor.co2', ids: ['sensor.co2'], aggregate: 'avg' },
      { id: 'sensor.battery', ids: ['sensor.temp', 'sensor.battery'], aggregate: 'avg' },
    ]);
  });

  it('puts temperature and humidity where they are listed in sensors', () => {
    const hass = makeHass();
    const room = resolveRoom(hass, {
      type: 'x',
      area: 'living_room',
      sensors: ['sensor.co2', 'sensor.hum', 'sensor.temp'],
    });
    expect(visibleSensorIds(hass, room)).toEqual(['sensor.co2', 'sensor.hum', 'sensor.temp']);
    const humFirst = resolveRoom(hass, { type: 'x', area: 'living_room', sensors: ['sensor.hum'] });
    expect(visibleSensorIds(hass, humFirst)).toEqual(['sensor.temp', 'sensor.hum']);
  });

  it('adds at most six alerts from an area', () => {
    const hass = makeHass();
    for (let i = 0; i < 6; i++) {
      const id = `binary_sensor.door_${i}`;
      hass.states[id] = entity(id, 'off', { device_class: 'door' });
      hass.entities![id] = { entity_id: id, area_id: 'living_room' };
    }
    expect(resolveRoom(hass, { type: 'x', area: 'living_room' }).alerts).toHaveLength(6);
  });
});

describe('alertRingPositions', () => {
  const dist = (p: { x: number; y: number }) => Math.hypot(p.x - 50, p.y - 50);

  it('places badges on a ring around the circle center', () => {
    expect(alertRingPositions(0)).toEqual([]);
    const six = alertRingPositions(6);
    expect(six).toHaveLength(6);
    six.forEach((p) => {
      expect(dist(p)).toBeCloseTo(38, 0);
    });
  });

  it('caps at six and keeps every badge in the visible part of the circle', () => {
    const all = alertRingPositions(9);
    expect(all).toHaveLength(6);
    // The card clips the circle's left 20% and everything below 73%.
    all.forEach((p) => {
      expect(p.x - 7.5).toBeGreaterThan(20);
      expect(p.y + 7.5).toBeLessThan(73);
    });
  });

  it('spaces six badges so they do not overlap', () => {
    const six = alertRingPositions(6);
    for (let i = 1; i < six.length; i++) {
      const [a, b] = [at(six, i - 1), at(six, i)];
      const gap = Math.hypot(b.x - a.x, b.y - a.y);
      expect(gap).toBeGreaterThan(15);
    }
  });

  it('fills the slots from the left', () => {
    const angle = (p: { x: number; y: number }) => (Math.atan2(50 - p.y, p.x - 50) * 180) / Math.PI;
    const one = at(alertRingPositions(1), 0);
    expect(angle(one)).toBeCloseTo(113, 0);
    const two = alertRingPositions(2);
    expect(two).toEqual(alertRingPositions(6).slice(0, 2));
    expect(at(two, 1).x).toBeGreaterThan(at(two, 0).x);
  });
});
