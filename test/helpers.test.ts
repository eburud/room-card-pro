import { describe, expect, it } from 'vitest';
import {
  areaEntityIds,
  computeDomain,
  entityIdList,
  entityName,
  formatState,
  hasRelevantChange,
  isActive,
  isToggleable,
  isUnavailable,
  mergeEntityList,
  normalizeEntity,
  resolveColor,
  resolveRoom,
  trackedEntityIds,
  validateConfig,
  withDefaultActions,
} from '../src/helpers';
import { entity, makeHass, withState } from './fixtures';

describe('validateConfig', () => {
  it('accepts an area-only config', () => {
    expect(validateConfig({ type: 'custom:room-card-pro', area: 'living_room' })).toBeTruthy();
  });

  it.each([
    [null, 'Invalid configuration'],
    ['nope', 'Invalid configuration'],
    [{ type: 'x' }, "Set at least one of 'area', 'name' or 'entities'"],
    [{ type: 'x', name: 'A', temperature_sensor: 'bad' }, "'temperature_sensor' is not a valid"],
    [{ type: 'x', name: 'A', humidity_sensor: 3 }, "'humidity_sensor' is not a valid"],
    [{ type: 'x', name: 'A', entities: 'light.a' }, "'entities' must be a list"],
    [{ type: 'x', name: 'A', entities: ['light.a', 'Bad'] }, "'entities[1]'"],
    [{ type: 'x', name: 'A', alerts: [{ name: 'x' }] }, "'alerts[0]'"],
    [{ type: 'x', name: 'A', sensors: [null] }, "'sensors[0]'"],
  ])('rejects %j', (config, message) => {
    expect(() => validateConfig(config)).toThrow(message);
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
    expect(formatState(hass, hass.states['sensor.temp'])).toBe('21.5 °C');
    expect(formatState(hass, hass.states['light.ceiling'])).toBe('on');
    const fmt = makeHass({ formatEntityState: (s) => `F:${s.state}` });
    expect(formatState(fmt, fmt.states['sensor.temp'])).toBe('F:21.5');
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
      temperature: 'sensor.temp',
      humidity: 'sensor.hum',
      sensors: [],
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
      temperature: 'sensor.co2',
      entities: [{ entity: 'light.lamp' }],
      alerts: [{ entity: 'binary_sensor.window', icon: 'mdi:window-open' }],
      sensors: [{ entity: 'sensor.co2' }],
    });
  });

  it('disables discovery with auto_entities: false', () => {
    const room = resolveRoom(makeHass(), {
      type: 'x',
      area: 'living_room',
      auto_entities: false,
    });
    expect(room).toMatchObject({ entities: [], alerts: [], temperature: undefined });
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
