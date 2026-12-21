import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/room-card-pro';
import { RoomCardPro } from '../src/room-card-pro';
import type { HomeAssistant, RoomCardConfig } from '../src/types';
import { makeHass, withState } from './fixtures';

async function mount(
  config: Partial<RoomCardConfig>,
  hass: HomeAssistant = makeHass(),
): Promise<RoomCardPro> {
  const card = document.createElement('room-card-pro');
  card.setConfig({ type: 'custom:room-card-pro', ...config });
  card.hass = hass;
  document.body.appendChild(card);
  await card.updateComplete;
  return card;
}

const $ = (card: RoomCardPro, sel: string) => card.shadowRoot!.querySelector<HTMLElement>(sel);
const $$ = (card: RoomCardPro, sel: string) => [
  ...card.shadowRoot!.querySelectorAll<HTMLElement>(sel),
];

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('room-card-pro', () => {
  it('registers itself for the card picker', () => {
    expect(window.customCards?.some((c) => c.type === 'room-card-pro')).toBe(true);
  });

  it('renders an area with climate, chips and active alerts', async () => {
    const card = await mount({ area: 'living_room' });
    expect($(card, '.name')?.textContent).toBe('Living room');
    const sensors = $$(card, '.sensor').map((s) => s.textContent?.trim());
    expect(sensors).toEqual(['21.5 °C', '45 %']);
    expect($$(card, '.chip')).toHaveLength(3);
    expect($$(card, '.chip.on')).toHaveLength(2);
    expect($(card, '.count')?.textContent).toBe('2 on');
    expect($$(card, '.alert')).toHaveLength(1);
    expect($(card, '.alert')?.getAttribute('aria-label')).toBe('Alert: Window');
    expect($(card, 'ha-card')?.classList.contains('active')).toBe(true);
  });

  it('does not highlight when disabled or nothing is on', async () => {
    const off = await mount({ name: 'Den', entities: ['light.lamp'] });
    expect($(off, 'ha-card')?.classList.contains('active')).toBe(false);
    expect($(off, '.count')).toBeNull();
    const disabled = await mount({ area: 'living_room', highlight_active: false });
    expect($(disabled, 'ha-card')?.classList.contains('active')).toBe(false);
  });

  it('applies the accent color', async () => {
    const card = await mount({ area: 'living_room', color: 'blue' });
    expect($(card, 'ha-card')?.getAttribute('style')).toContain('--rcp-accent:var(--blue-color)');
  });

  it('shows unavailable and missing entities clearly', async () => {
    const card = await mount({
      name: 'Den',
      entities: ['switch.fan', 'light.ghost'],
      sensors: ['sensor.gone'],
      temperature_sensor: 'sensor.temp',
    });
    const [fan, ghost] = $$(card, '.chip');
    expect(fan.classList.contains('unavailable')).toBe(true);
    expect(fan.getAttribute('aria-label')).toBe('Fan plug: Unavailable');
    expect(fan.hasAttribute('aria-pressed')).toBe(false);
    expect(ghost.classList.contains('missing')).toBe(true);
    expect(ghost.title).toBe('Entity not found: light.ghost');
    expect($$(card, '.sensor')).toHaveLength(1);

    card.hass = withState(card.hass!, 'sensor.temp', 'unknown');
    await card.updateComplete;
    expect($(card, '.sensor')?.textContent?.trim()).toBe('Unavailable');
  });

  it('warns when the area does not exist', async () => {
    const card = await mount({ area: 'attic' });
    expect($(card, '.warning')?.textContent?.trim()).toBe('Area not found: attic');
  });

  it('respects name/state visibility options and custom icons', async () => {
    const card = await mount({
      name: 'Den',
      show_entity_names: false,
      show_entity_states: true,
      entities: [{ entity: 'light.ceiling', icon: 'mdi:ceiling-light' }],
      alerts: [{ entity: 'binary_sensor.window', icon: 'mdi:window-open' }],
      sensors: ['sensor.co2'],
    });
    expect($(card, '.chip-name')).toBeNull();
    expect($(card, '.chip-state')?.textContent).toBe('on');
    expect(($(card, '.chip ha-icon') as unknown as { icon: string }).icon).toBe(
      'mdi:ceiling-light',
    );
    expect(($(card, '.alert ha-icon') as unknown as { icon: string }).icon).toBe('mdi:window-open');
    expect($(card, '.sensor ha-state-icon')).not.toBeNull();
  });

  it('toggles a light on tap via hass-action', async () => {
    const card = await mount({ area: 'living_room' });
    const listener = vi.fn();
    card.addEventListener('hass-action', listener);
    $(card, '.chip')!.click();
    expect(listener).toHaveBeenCalledOnce();
    expect(listener.mock.calls[0][0].detail).toEqual({
      action: 'tap',
      config: {
        entity: 'light.ceiling',
        tap_action: { action: 'toggle' },
        hold_action: { action: 'more-info' },
      },
    });
  });

  it('opens more-info on hold', async () => {
    vi.useFakeTimers();
    const card = await mount({ area: 'living_room' });
    const listener = vi.fn();
    card.addEventListener('hass-action', listener);
    const chip = $(card, '.chip')!;
    chip.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(600);
    chip.click();
    expect(listener).toHaveBeenCalledOnce();
    expect(listener.mock.calls[0][0].detail.action).toBe('hold');
  });

  it('opens alert more-info on click', async () => {
    const card = await mount({ area: 'living_room' });
    const listener = vi.fn();
    card.addEventListener('hass-action', listener);
    $(card, '.alert')!.click();
    expect(listener.mock.calls[0][0].detail.config.tap_action).toEqual({ action: 'more-info' });
  });

  it('runs card actions from the header, with keyboard support', async () => {
    const plain = await mount({ area: 'living_room' });
    expect($(plain, '.header')?.getAttribute('role')).toBeNull();

    const card = await mount({
      area: 'living_room',
      tap_action: { action: 'navigate', navigation_path: '/lovelace/living' },
    });
    const header = $(card, '.header')!;
    expect(header.getAttribute('role')).toBe('button');
    expect(header.getAttribute('tabindex')).toBe('0');
    const listener = vi.fn();
    card.addEventListener('hass-action', listener);
    header.click();
    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener.mock.calls[0][0].detail.config.tap_action.navigation_path).toBe(
      '/lovelace/living',
    );
  });

  it('uses the latest config for actions after reconfiguring', async () => {
    const card = await mount({ name: 'Den', entities: ['light.ceiling'] });
    card.setConfig({
      type: 'custom:room-card-pro',
      name: 'Den',
      entities: [{ entity: 'light.ceiling', tap_action: { action: 'more-info' } }],
    });
    await card.updateComplete;
    const listener = vi.fn();
    card.addEventListener('hass-action', listener);
    $(card, '.chip')!.click();
    expect(listener.mock.calls[0][0].detail.config.tap_action).toEqual({ action: 'more-info' });
  });

  it('skips re-rendering for unrelated state changes', async () => {
    const card = await mount({ area: 'living_room' });
    const render = vi.spyOn(card as unknown as { render: () => unknown }, 'render');
    card.hass = withState(card.hass!, 'light.kitchen', 'off');
    await card.updateComplete;
    expect(render).not.toHaveBeenCalled();
    card.hass = withState(card.hass!, 'light.lamp', 'on');
    await card.updateComplete;
    expect(render).toHaveBeenCalledOnce();
    expect($(card, '.count')?.textContent).toBe('3 on');
  });

  it('renders nothing without hass', async () => {
    const card = document.createElement('room-card-pro');
    card.setConfig({ type: 'custom:room-card-pro', name: 'X' });
    document.body.appendChild(card);
    await card.updateComplete;
    expect(card.shadowRoot!.querySelector('ha-card')).toBeNull();
  });

  it('throws readable config errors', () => {
    const card = document.createElement('room-card-pro');
    expect(() => card.setConfig({ type: 'custom:room-card-pro' })).toThrow(
      "Set at least one of 'area', 'name' or 'entities'",
    );
  });

  it('exposes card metadata', () => {
    const card = document.createElement('room-card-pro');
    expect(card.getCardSize()).toBe(3);
    expect(card.getGridOptions()).toEqual({ columns: 6, min_columns: 4 });
    expect(RoomCardPro.getStubConfig(makeHass())).toEqual({ area: 'living_room' });
    expect(RoomCardPro.getStubConfig()).toEqual({ name: 'Living room' });
    expect(RoomCardPro.getConfigElement().tagName.toLowerCase()).toBe('room-card-pro-editor');
  });

  it('cleans up on disconnect', async () => {
    const card = await mount({ area: 'living_room' });
    card.remove();
    expect((card as unknown as { _gestures: Map<string, unknown> })._gestures.size).toBe(0);
  });
});
