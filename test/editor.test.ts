import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ALERT_PREFIX,
  BUTTON_PREFIX,
  SENSOR_PREFIX,
  buildSchema,
  fromFormData,
  loadHaForm,
  toFormData,
} from '../src/editor';
import { at, eventDetail, makeHass } from './fixtures';

type Schema = Record<string, unknown>;

afterEach(() => {
  document.body.innerHTML = '';
  delete (window as unknown as { loadCardHelpers?: unknown }).loadCardHelpers;
});

describe('editor data mapping', () => {
  const base = { type: 'custom:room-card-pro', area: 'living_room' };

  it('fills defaults and flattens entity lists', () => {
    expect(
      toFormData({ ...base, entities: [{ entity: 'light.a', name: 'A' }, 'light.b'] }),
    ).toMatchObject({
      auto_devices: true,
      auto_sensors: true,
      auto_alerts: true,
      highlight_active: true,
      entities: ['light.a', 'light.b'],
      alerts: undefined,
    });
  });

  it('drops defaults and empty values, keeps entity options', () => {
    const previous = { ...base, entities: [{ entity: 'light.a', name: 'A' }] };
    const next = fromFormData(previous, {
      ...toFormData(previous),
      name: '',
      color: 'blue',
      entities: ['light.a', 'light.b'],
      alerts: [],
    });
    expect(next).toEqual({
      type: 'custom:room-card-pro',
      area: 'living_room',
      color: 'blue',
      entities: [{ entity: 'light.a', name: 'A' }, 'light.b'],
    });
  });

  it('keeps non-default booleans', () => {
    const next = fromFormData(base, { ...toFormData(base), auto_alerts: false });
    expect(next).toEqual({ ...base, auto_alerts: false });
  });

  it('shows turned-off area settings and saves only those', () => {
    const previous = { ...base, auto_devices: false, auto_alerts: false };
    const data = toFormData(previous);
    expect(data).toMatchObject({ auto_devices: false, auto_sensors: true, auto_alerts: false });
    const next = fromFormData(previous, { ...data, auto_alerts: true });
    expect(next).toEqual({ ...base, auto_devices: false });
  });

  it('places each area setting in its own section', () => {
    const names = (title: string) =>
      (buildSchema().find((s) => s.title === title)!.schema as Schema[]).map((f) => f.name);
    expect(names('Sensors')[0]).toBe('auto_sensors');
    expect(names('Devices').slice(0, 2)).toEqual(['auto_devices', 'entities']);
    expect(names('Alerts').slice(0, 2)).toEqual(['auto_alerts', 'alerts']);
    expect(names('Devices')).not.toContain('alerts');
    expect(names('Alerts')).not.toContain('entities');
  });

  it('titles sections by entity id when the entity is unknown', () => {
    const titles = (hass?: Parameters<typeof buildSchema>[0]) =>
      buildSchema(hass, {
        ...base,
        entities: ['light.ghost'],
        alerts: ['binary_sensor.ghost'],
      })
        .flatMap((s) => (s.schema as Schema[] | undefined) ?? [])
        .filter((s) => s.type === 'expandable')
        .map((s) => s.title);
    const expected = ['Button 1: light.ghost', 'Alert 1: binary_sensor.ghost'];
    expect(titles(makeHass())).toEqual(expected);
    expect(titles(undefined)).toEqual(expected);
  });

  it('adds a settings section per button, keyed by entity', () => {
    const schema = buildSchema(makeHass(), {
      ...base,
      entities: ['light.ceiling', 'switch.fan', 'media_player.tv'],
    });
    const devices = schema.find((s) => s.title === 'Devices')!.schema as Schema[];
    const sections = devices.filter((s) => s.type === 'expandable');
    expect(sections.map((s) => [s.name, s.title])).toEqual([
      ['button__light.ceiling', 'Button 1: Ceiling'],
      ['button__switch.fan', 'Button 2: Fan plug'],
      ['button__media_player.tv', 'Button 3: TV'],
    ]);
    const fields = (at(sections, 0).schema as Schema[]).flatMap(
      (f) => (f.schema as Schema[] | undefined) ?? [f],
    );
    expect(fields.map((f) => f.name)).toEqual([
      'group',
      'name',
      'icon',
      'color',
      'show',
      'invert',
      'tap_action',
      'hold_action',
      'double_tap_action',
    ]);
    const tap = (s: Schema) =>
      (
        (s.schema as Schema[]).find((f) => f.name === 'tap_action')!.selector as {
          ui_action: { default_action: string };
        }
      ).ui_action.default_action;
    expect(tap(at(sections, 0))).toBe('toggle');
    expect(tap(at(sections, 2))).toBe('more-info');
    expect(
      buildSchema(makeHass(), base).flatMap((s) => (s.schema as Schema[] | undefined) ?? []),
    ).not.toContainEqual(expect.objectContaining({ type: 'expandable' }));
  });

  it('round-trips button settings and drops cleared ones', () => {
    const previous = {
      ...base,
      entities: [
        { entity: 'light.a', name: 'A', icon: 'mdi:lamp', unknown_option: 1 } as never,
        'light.b',
      ],
    };
    const data = toFormData(previous);
    expect(data[`${BUTTON_PREFIX}light.a`]).toMatchObject({ name: 'A', icon: 'mdi:lamp' });
    const next = fromFormData(previous, {
      ...data,
      [`${BUTTON_PREFIX}light.a`]: { name: '', icon: 'mdi:lamp', color: 'state' },
      [`${BUTTON_PREFIX}light.b`]: {
        color: 'purple',
        tap_action: { action: 'more-info' },
      },
    });
    expect(next.entities).toEqual([
      { entity: 'light.a', icon: 'mdi:lamp', unknown_option: 1 },
      { entity: 'light.b', color: 'purple', tap_action: { action: 'more-info' } },
    ]);
    expect(Object.keys(next).some((k) => k.startsWith(BUTTON_PREFIX))).toBe(false);
    const cleared = fromFormData(previous, {
      ...data,
      [`${BUTTON_PREFIX}light.a`]: {},
    });
    expect(cleared.entities).toEqual([{ entity: 'light.a', unknown_option: 1 }, 'light.b']);
  });

  it('shows color, pulse and icon when on in each alert section, saving only what is not automatic', () => {
    const config = {
      ...base,
      alerts: [
        'binary_sensor.window',
        { entity: 'binary_sensor.motion', severity: 'info' as const },
      ],
    };
    const devices = buildSchema(makeHass(), config).find((s) => s.title === 'Alerts')!
      .schema as Schema[];
    const sections = devices.filter((s) => (s.name as string).startsWith(ALERT_PREFIX));
    expect(sections.map((s) => s.title)).toEqual(['Alert 1: Window', 'Alert 2: Motion']);
    const fields = at(sections, 0).schema as {
      name: string;
      selector?: {
        select?: { custom_value?: boolean; options: { value: string; label: string }[] };
      };
    }[];
    // Every field sits directly in the section, with no nested section.
    expect(fields.map((f) => f.name)).toEqual([
      'group',
      'active_color',
      'active_pulse',
      'active_icon',
      'show',
      'invert',
      '',
      'tap_action',
      'hold_action',
      'double_tap_action',
    ]);
    const color = at(fields, 1).selector!.select!;
    expect(color.custom_value).toBe(true);
    expect(color.options.slice(0, 4)).toEqual([
      {
        value: 'auto',
        label: 'Automatic: red for leak, smoke, gas and jammed locks, else the card color',
      },
      { value: 'card', label: "The card's accent color" },
      { value: 'state', label: "The icon's own color" },
      { value: 'red', label: 'Red' },
    ]);
    expect(at(fields, 2).selector!.select!.options.map((o) => o.value)).toEqual([
      'auto',
      'on',
      'off',
    ]);

    const data = toFormData(config);
    expect(data[`${ALERT_PREFIX}binary_sensor.window`]).toMatchObject({
      active_icon: undefined,
      active_color: 'auto',
      active_pulse: 'auto',
      show: 'always',
    });
    expect(data[`${ALERT_PREFIX}binary_sensor.window`]).not.toHaveProperty('active');
    const pulse = (value: boolean) =>
      toFormData({
        ...base,
        alerts: [{ entity: 'binary_sensor.window', active: { pulse: value } }],
      })[`${ALERT_PREFIX}binary_sensor.window`];
    expect(pulse(true)).toMatchObject({ active_pulse: 'on' });
    expect(pulse(false)).toMatchObject({ active_pulse: 'off' });
    // A deprecated severity shows as its color.
    expect(data[`${ALERT_PREFIX}binary_sensor.motion`]).toMatchObject({
      active_color: 'blue',
      active_pulse: 'auto',
    });
    // Saving unchanged turns the severity into active.
    expect(fromFormData(config, data).alerts).toEqual([
      'binary_sensor.window',
      { entity: 'binary_sensor.motion', active: { color: 'blue' } },
    ]);
    const next = fromFormData(config, {
      ...data,
      [`${ALERT_PREFIX}binary_sensor.window`]: {
        active_icon: 'mdi:window-open',
        active_color: 'card',
        active_pulse: 'on',
        show: 'active',
        hold_action: { action: 'more-info' },
      },
      [`${ALERT_PREFIX}binary_sensor.motion`]: {
        active_icon: '',
        active_color: 'auto',
        active_pulse: 'auto',
        show: 'always',
      },
    });
    expect(next.alerts).toEqual([
      {
        entity: 'binary_sensor.window',
        active: { icon: 'mdi:window-open', color: 'card', pulse: true },
        show: 'active',
        hold_action: { action: 'more-info' },
      },
      'binary_sensor.motion',
    ]);
    // Don't pulse, a typed CSS color, and a section without the fields.
    const typed = fromFormData(config, {
      ...data,
      [`${ALERT_PREFIX}binary_sensor.window`]: { active_color: '#ff0000', active_pulse: 'off' },
      [`${ALERT_PREFIX}binary_sensor.motion`]: { show: 'always' },
    });
    expect(typed.alerts).toEqual([
      { entity: 'binary_sensor.window', active: { color: '#ff0000', pulse: false } },
      'binary_sensor.motion',
    ]);
    const show = (at(sections, 0).schema as Schema[]).find((f) => f.name === 'show') as {
      selector: { select: { options: { value: string }[] } };
    };
    expect(show.selector.select.options.map((o) => o.value)).toEqual([
      'always',
      'active',
      'inactive',
    ]);
    expect(Object.keys(next).some((k) => k.startsWith(ALERT_PREFIX))).toBe(false);
  });

  it('shows a group as its first member, with the others in Group with', () => {
    const group = { group: ['light.b', 'light.c'], name: 'Lights' };
    const config = { ...base, entities: ['light.a', group] };
    const data = toFormData(config);
    expect(data.entities).toEqual(['light.a', 'light.b']);
    expect(data[`${BUTTON_PREFIX}light.b`]).toMatchObject({ group: ['light.c'], name: 'Lights' });
    expect(data[`${BUTTON_PREFIX}light.a`]).toMatchObject({ group: [] });
    // Saving the form unchanged keeps the group, and a reorder moves it whole.
    expect(fromFormData(config, data).entities).toEqual(['light.a', group]);
    const reordered = fromFormData(config, { ...data, entities: ['light.b', 'light.a'] });
    expect(reordered.entities).toEqual([group, 'light.a']);
    // Removing the first member removes the group.
    expect(fromFormData(config, { ...data, entities: ['light.a'] }).entities).toEqual(['light.a']);
  });

  it('makes a group from Group with, and one entity again when cleared', () => {
    const config = {
      ...base,
      entities: [{ entity: 'light.a', icon: 'mdi:lamp' }, 'light.b'],
      alerts: [{ group: ['lock.a', 'lock.b'], active: { color: 'orange' } }],
    };
    const data = toFormData(config);
    const next = fromFormData(config, {
      ...data,
      [`${BUTTON_PREFIX}light.a`]: {
        ...(data[`${BUTTON_PREFIX}light.a`] as object),
        // Duplicates and the item's own entity are dropped.
        group: ['light.c', 'light.a', 'light.c', 'light.d'],
      },
      [`${ALERT_PREFIX}lock.a`]: { ...(data[`${ALERT_PREFIX}lock.a`] as object), group: [] },
    });
    expect(next.entities).toEqual([
      { group: ['light.a', 'light.c', 'light.d'], icon: 'mdi:lamp' },
      'light.b',
    ]);
    expect(next.alerts).toEqual([{ entity: 'lock.a', active: { color: 'orange' } }]);
    // A cleared group with no other options becomes a plain id.
    const plain = fromFormData(
      { ...base, entities: [{ group: ['light.a', 'light.b'] }] },
      { entities: ['light.a'], [`${BUTTON_PREFIX}light.a`]: { group: undefined } },
    );
    expect(plain.entities).toEqual(['light.a']);
  });

  it('titles a group section with its size and offers only alert domains', () => {
    const config = {
      ...base,
      entities: [{ group: ['light.ceiling', 'light.lamp'] }],
      alerts: [{ group: ['lock.front', 'lock.back', 'lock.x'], name: 'Locks' }],
    };
    const schema = buildSchema(makeHass(), config);
    const section = (title: string, prefix: string) =>
      (schema.find((s) => s.title === title)!.schema as Schema[]).filter((s) =>
        (s.name as string).startsWith(prefix),
      );
    const [button] = section('Devices', BUTTON_PREFIX);
    const [alert] = section('Alerts', ALERT_PREFIX);
    expect(button!.title).toBe('Button 1: Ceiling (2 entities)');
    expect(alert!.title).toBe('Alert 1: Locks (3 entities)');
    const picker = (s: Schema) =>
      (
        (s.schema as Schema[]).find((f) => f.name === 'group')!.selector as {
          entity: Record<string, unknown>;
        }
      ).entity;
    expect(picker(button!)).toEqual({ multiple: true, exclude_entities: ['light.ceiling'] });
    expect(picker(alert!)).toMatchObject({ filter: { domain: ['binary_sensor', 'lock'] } });
    // A group of lights toggles on tap by default, like a single light.
    const tap = (button!.schema as Schema[]).find((f) => f.name === 'tap_action')!.selector;
    expect(tap).toEqual({ ui_action: { default_action: 'toggle' } });
  });

  it('maps invert to a switch and drops it when off', () => {
    const config = {
      ...base,
      entities: [{ entity: 'light.a', invert: true }, 'light.b'],
      alerts: ['binary_sensor.a'],
    };
    const data = toFormData(config);
    expect(data[`${BUTTON_PREFIX}light.b`]).toMatchObject({ invert: false });
    expect(data[`${BUTTON_PREFIX}light.a`]).toMatchObject({ invert: true });
    const next = fromFormData(config, {
      ...data,
      [`${BUTTON_PREFIX}light.a`]: { invert: false },
      [`${ALERT_PREFIX}binary_sensor.a`]: { invert: true },
    });
    expect(next.entities).toEqual(['light.a', 'light.b']);
    expect(next.alerts).toEqual([{ entity: 'binary_sensor.a', invert: true }]);
  });

  it('picks several climate sensors and how to combine them', () => {
    const names = (config: Parameters<typeof buildSchema>[1]) =>
      (buildSchema(makeHass(), config).find((s) => s.title === 'Sensors')!.schema as Schema[])
        .map((f) => f.name)
        .slice(1, 5);
    expect(names(base)).toEqual(['temperature_sensor', 'humidity_sensor', 'co2_sensor', 'sensors']);
    expect(names({ ...base, humidity_sensor: ['sensor.a', 'sensor.b'] })).toEqual([
      'temperature_sensor',
      'humidity_sensor',
      'humidity_aggregate',
      'co2_sensor',
    ]);

    const config = {
      ...base,
      temperature_sensor: 'sensor.a',
      co2_sensor: ['sensor.c', 'sensor.d'],
    };
    const data = toFormData(config);
    expect(data).toMatchObject({
      temperature_sensor: ['sensor.a'],
      co2_sensor: ['sensor.c', 'sensor.d'],
      co2_aggregate: 'avg',
    });
    expect(data.humidity_sensor).toBeUndefined();
    expect(fromFormData(config, data)).toEqual(config);
    // Several are kept as a list with a chosen aggregate; one as an id, and
    // its aggregate goes.
    expect(
      fromFormData(config, {
        ...data,
        temperature_sensor: ['sensor.a', 'sensor.b'],
        temperature_aggregate: 'max',
        co2_sensor: ['sensor.c'],
        co2_aggregate: 'min',
      }),
    ).toEqual({
      ...base,
      temperature_sensor: ['sensor.a', 'sensor.b'],
      temperature_aggregate: 'max',
      co2_sensor: 'sensor.c',
    });
    // A single id from the form and a cleared picker.
    expect(
      fromFormData(config, { ...data, temperature_sensor: 'sensor.b', co2_sensor: [] }),
    ).toEqual({ ...base, temperature_sensor: 'sensor.b' });
  });

  it('adds a section per sensor to show or change its icon', () => {
    const config = {
      ...base,
      sensors: ['sensor.co2', { entity: 'sensor.hum', icon: 'mdi:water' }],
    };
    const section = buildSchema(makeHass(), config).find((s) => s.title === 'Sensors')!;
    const fields = section.schema as Schema[];
    expect(fields.map((f) => f.name).slice(-3)).toEqual([
      'sensor_icons',
      SENSOR_PREFIX + 'sensor.co2',
      SENSOR_PREFIX + 'sensor.hum',
    ]);
    const co2 = fields.at(-2)!;
    expect(co2.title).toBe('Sensor 1: CO2');
    expect((co2.schema as Schema[]).map((f) => f.name)).toEqual(['show_icon', 'icon']);

    const data = toFormData(config);
    expect(data.sensors).toEqual(['sensor.co2', 'sensor.hum']);
    expect(data[SENSOR_PREFIX + 'sensor.co2']).toEqual({ show_icon: false, icon: undefined });
    expect(data[SENSOR_PREFIX + 'sensor.hum']).toEqual({ show_icon: true, icon: 'mdi:water' });
    expect(toFormData({ ...config, sensor_icons: true })[SENSOR_PREFIX + 'sensor.co2']).toEqual({
      show_icon: true,
      icon: undefined,
    });

    // Unchanged: nothing extra is saved.
    expect(fromFormData(config, data)).toEqual(config);
    // Turn on one icon, clear the other's icon, and hide it.
    const next = fromFormData(config, {
      ...data,
      [SENSOR_PREFIX + 'sensor.co2']: { show_icon: true },
      [SENSOR_PREFIX + 'sensor.hum']: { show_icon: false, icon: '' },
    });
    expect(next.sensors).toEqual([{ entity: 'sensor.co2', show_icon: true }, 'sensor.hum']);
    // With icons on for the card, only a sensor that hides its icon is saved.
    const all = fromFormData(config, {
      ...data,
      sensor_icons: true,
      [SENSOR_PREFIX + 'sensor.co2']: { show_icon: true },
      [SENSOR_PREFIX + 'sensor.hum']: { show_icon: false, icon: 'mdi:water' },
    });
    expect(all).toMatchObject({
      sensor_icons: true,
      sensors: ['sensor.co2', { entity: 'sensor.hum', icon: 'mdi:water', show_icon: false }],
    });
  });

  it('keeps button settings with their entity when the list is reordered', () => {
    const previous = { ...base, entities: [{ entity: 'light.a', icon: 'mdi:lamp' }, 'light.b'] };
    expect(toFormData(previous)[`${BUTTON_PREFIX}light.b`]).toMatchObject({ show: 'always' });
    const next = fromFormData(previous, {
      ...toFormData(previous),
      entities: ['light.b', 'light.a', 'light.c'],
    });
    expect(next.entities).toEqual(['light.b', { entity: 'light.a', icon: 'mdi:lamp' }, 'light.c']);
  });

  it('makes every entity list reorderable', () => {
    const fields = buildSchema().flatMap(
      (s) =>
        (s.schema as
          { name: string; selector: { entity?: { reorder?: boolean } } }[] | undefined) ?? [s],
    );
    for (const name of ['sensors', 'entities', 'alerts']) {
      const field = fields.find((f) => (f as { name: string }).name === name) as {
        selector: { entity: { reorder?: boolean } };
      };
      expect(field.selector.entity.reorder).toBe(true);
    }
  });

  it('builds a localized schema', () => {
    const schema = buildSchema(makeHass({ locale: { language: 'nb' } }));
    expect(schema.map((s) => s.title).filter(Boolean)).toEqual([
      'Sensorer',
      'Enheter',
      'Varsler',
      'Utseende',
      'Interaksjoner',
    ]);
  });
});

describe('room-card-pro-editor', () => {
  it('renders ha-form with localized labels and emits config-changed', async () => {
    const editor = document.createElement('room-card-pro-editor');
    editor.hass = makeHass();
    editor.setConfig({ type: 'custom:room-card-pro', area: 'living_room' });
    document.body.appendChild(editor);
    await editor.updateComplete;

    const form = editor.shadowRoot!.querySelector('ha-form') as unknown as HTMLElement & {
      data: Record<string, unknown>;
      computeLabel: (s: { name: string }) => string;
    };
    expect(form.data.area).toBe('living_room');
    expect(form.computeLabel({ name: 'temperature_sensor' })).toBe('Temperature sensors');
    const helper = (form as unknown as { computeHelper: (s: { name: string }) => unknown })
      .computeHelper;
    expect(helper({ name: 'alerts' })).toContain('left to right');
    expect(helper({ name: 'name' })).toBeUndefined();
    const label = form.computeLabel as unknown as (
      s: { name: string },
      d?: unknown,
      o?: { path?: string[] },
    ) => string;
    expect(label({ name: 'color' })).toBe('Accent color');
    expect(label({ name: 'color' }, {}, { path: ['button__light.ceiling'] })).toBe('Color when on');
    const alert = { path: ['alert__binary_sensor.window'] };
    expect(label({ name: 'active_color' }, {}, alert)).toBe('Color when on');
    expect(label({ name: 'active_pulse' }, {}, alert)).toBe('Pulse');
    expect(label({ name: 'active_icon' }, {}, alert)).toBe('Icon when on');
    expect(label({ name: 'hold_action' }, {}, alert)).toBe('Hold action');
    expect(helper({ name: 'active_color' })).toBe('Pick a color, or type any CSS color.');
    expect(label({ name: 'show' }, {}, { path: ['alert__binary_sensor.window'] })).toBe('Show');
    expect(label({ name: 'show_icon' }, {}, { path: ['sensor__sensor.co2'] })).toBe('Show icon');
    expect(label({ name: 'sensor_icons' })).toBe('Show an icon before each sensor');

    const listener = vi.fn<(ev: Event) => void>();
    editor.addEventListener('config-changed', listener);
    form.dispatchEvent(
      new CustomEvent('value-changed', { detail: { value: { ...form.data, name: 'Lounge' } } }),
    );
    expect((eventDetail(listener) as { config: unknown }).config).toEqual({
      type: 'custom:room-card-pro',
      area: 'living_room',
      name: 'Lounge',
    });
  });

  it('renders nothing until configured', async () => {
    const editor = document.createElement('room-card-pro-editor');
    document.body.appendChild(editor);
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector('ha-form')).toBeNull();
    editor.dispatchEvent(new CustomEvent('value-changed', { detail: { value: {} } }));
  });

  it('ignores form events before config is set', () => {
    const editor = document.createElement('room-card-pro-editor');
    const listener = vi.fn<(ev: Event) => void>();
    editor.addEventListener('config-changed', listener);
    (editor as unknown as { _valueChanged: (e: CustomEvent) => void })._valueChanged(
      new CustomEvent('value-changed', { detail: { value: {} } }),
    );
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('loadHaForm', () => {
  it('returns early without card helpers', async () => {
    await expect(loadHaForm()).resolves.toBeUndefined();
  });

  it('loads a built-in card editor to register ha-form', async () => {
    const getConfigElement = vi.fn().mockResolvedValue(undefined);
    const createCardElement = vi.fn().mockResolvedValue({ constructor: { getConfigElement } });
    (window as unknown as { loadCardHelpers: unknown }).loadCardHelpers = () =>
      Promise.resolve({
        createCardElement,
      });
    await loadHaForm();
    expect(createCardElement).toHaveBeenCalledWith({ type: 'entities', entities: [] });
    expect(getConfigElement).toHaveBeenCalledOnce();
  });

  it('does nothing when ha-form already exists', async () => {
    customElements.define('ha-form', class extends HTMLElement {});
    const loader = vi.fn();
    (window as unknown as { loadCardHelpers: unknown }).loadCardHelpers = loader;
    await loadHaForm();
    expect(loader).not.toHaveBeenCalled();
  });
});
