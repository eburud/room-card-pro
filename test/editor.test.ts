import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  RoomCardProEditor,
  buildSchema,
  fromFormData,
  loadHaForm,
  toFormData,
} from '../src/editor';
import { makeHass } from './fixtures';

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
      auto_entities: true,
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
    expect(fromFormData(base, { ...base, auto_entities: false })).toMatchObject({
      auto_entities: false,
    });
  });

  it('makes every entity list reorderable', () => {
    const fields = buildSchema().flatMap(
      (s) => (s.schema as { name: string; selector: { entity?: { reorder?: boolean } } }[]) ?? [s],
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
      'Enheter og varsler',
      'Utseende',
      'Interaksjoner',
    ]);
  });
});

describe('room-card-pro-editor', () => {
  it('renders ha-form with localized labels and emits config-changed', async () => {
    const editor = document.createElement('room-card-pro-editor') as RoomCardProEditor;
    editor.hass = makeHass();
    editor.setConfig({ type: 'custom:room-card-pro', area: 'living_room' });
    document.body.appendChild(editor);
    await editor.updateComplete;

    const form = editor.shadowRoot!.querySelector('ha-form') as unknown as HTMLElement & {
      data: Record<string, unknown>;
      computeLabel: (s: { name: string }) => string;
    };
    expect(form.data.area).toBe('living_room');
    expect(form.computeLabel({ name: 'temperature_sensor' })).toBe('Temperature sensor');
    const helper = (form as unknown as { computeHelper: (s: { name: string }) => unknown })
      .computeHelper;
    expect(helper({ name: 'alerts' })).toContain('left to right');
    expect(helper({ name: 'name' })).toBeUndefined();

    const listener = vi.fn();
    editor.addEventListener('config-changed', listener);
    form.dispatchEvent(
      new CustomEvent('value-changed', { detail: { value: { ...form.data, name: 'Lounge' } } }),
    );
    expect(listener.mock.calls[0][0].detail.config).toEqual({
      type: 'custom:room-card-pro',
      area: 'living_room',
      name: 'Lounge',
    });
  });

  it('renders nothing until configured', async () => {
    const editor = document.createElement('room-card-pro-editor') as RoomCardProEditor;
    document.body.appendChild(editor);
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector('ha-form')).toBeNull();
    editor.dispatchEvent(new CustomEvent('value-changed', { detail: { value: {} } }));
  });

  it('ignores form events before config is set', () => {
    const editor = document.createElement('room-card-pro-editor') as RoomCardProEditor;
    const listener = vi.fn();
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
    (window as unknown as { loadCardHelpers: unknown }).loadCardHelpers = async () => ({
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
