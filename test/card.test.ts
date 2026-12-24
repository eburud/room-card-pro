import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/room-card-pro';
import { RoomCardPro } from '../src/room-card-pro';
import type { HomeAssistant, RoomCardConfig } from '../src/types';
import { alertRingPositions } from '../src/helpers';
import type { ActionTarget } from '../src/actions';
import { at, eventDetail, makeHass, stateOf, withState } from './fixtures';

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

/** What the card puts in a hass-action event. */
const actionOf = (listener: Parameters<typeof eventDetail>[0], n = 0) =>
  eventDetail(listener, n) as { config: ActionTarget; action: string };

/** A listener for the card's events. */
const listen = () => vi.fn<(ev: Event) => void>();

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('room-card-pro', () => {
  it('registers itself for the card picker', () => {
    expect(window.customCards?.some((c) => c.type === 'room-card-pro')).toBe(true);
  });

  it('redraws on a forced update with no property change', async () => {
    const card = await mount({ area: 'living_room' });
    const render = vi.spyOn(card as unknown as { render: () => unknown }, 'render');
    card.requestUpdate();
    await card.updateComplete;
    expect(render).toHaveBeenCalledOnce();
  });

  it('renders an area with sensors, round buttons, bubble and active alerts', async () => {
    const card = await mount({ area: 'living_room' });
    expect($(card, '.name')?.textContent).toBe('Living room');
    const sensors = $$(card, '.sensor').map((s) => s.textContent.trim());
    expect(sensors).toEqual(['21.5 °C', '45 %']);
    expect($$(card, '.secondary .sensors')).toHaveLength(1);
    expect(($(card, '.bubble .room-icon') as unknown as { icon: string }).icon).toBe('mdi:sofa');
    expect($$(card, '.buttons .button')).toHaveLength(3);
    expect($$(card, '.button.on')).toHaveLength(2);
    expect($(card, '.button')?.getAttribute('style')).toContain(
      '--rcp-button-on:var(--state-light-active-color, var(--rcp-accent))',
    );
    // Every alert shows: the open window highlighted, the quiet motion sensor dimmed.
    const alerts = $$(card, '.bubble .status .alert');
    expect(alerts.map((a) => a.getAttribute('aria-label'))).toEqual([
      'Motion: off',
      'Alert: Window',
    ]);
    expect(alerts.map((a) => a.classList.contains('active'))).toEqual([false, true]);
    expect($(card, 'ha-card')?.classList.contains('active')).toBe(true);
  });

  it('does not highlight when disabled or nothing is on', async () => {
    const off = await mount({ name: 'Den', entities: ['light.lamp'] });
    expect($(off, 'ha-card')?.classList.contains('active')).toBe(false);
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
    const [fan, ghost] = $$(card, '.button');
    expect(fan!.classList.contains('unavailable')).toBe(true);
    expect(fan!.getAttribute('aria-label')).toBe('Fan plug: Unavailable');
    expect(fan!.hasAttribute('aria-pressed')).toBe(false);
    expect(ghost!.classList.contains('missing')).toBe(true);
    expect(ghost!.title).toBe('Entity not found: light.ghost');
    expect($$(card, '.sensor')).toHaveLength(1);

    card.hass = withState(card.hass!, 'sensor.temp', 'unknown');
    await card.updateComplete;
    expect($(card, '.sensor')?.textContent.trim()).toBe('—');
    expect($(card, '.sensor')?.title).toBe('Temperature: Unavailable');
  });

  it('warns when the area does not exist', async () => {
    const card = await mount({ area: 'attic' });
    expect($(card, '.warning')?.textContent.trim()).toBe('Area not found: attic');
  });

  it('uses custom icons and labels buttons with name and state', async () => {
    const card = await mount({
      name: 'Den',
      entities: [{ entity: 'light.ceiling', icon: 'mdi:ceiling-light' }, 'media_player.tv'],
      alerts: [{ entity: 'binary_sensor.window', icon: 'mdi:window-open' }],
      sensors: ['sensor.co2'],
    });
    const [light, tv] = $$(card, '.button');
    expect((light!.querySelector('ha-icon') as unknown as { icon: string }).icon).toBe(
      'mdi:ceiling-light',
    );
    expect(light!.getAttribute('aria-label')).toBe('Ceiling: on');
    expect(tv!.querySelector('ha-state-icon')).not.toBeNull();
    expect(($(card, '.alert ha-icon') as unknown as { icon: string }).icon).toBe('mdi:window-open');
    expect($(card, '.sensor')?.textContent).toBe('612 ppm');
  });

  it('shows sensor icons when asked, with a chosen icon or the state icon', async () => {
    const card = await mount({
      area: 'living_room',
      sensors: [{ entity: 'sensor.co2', icon: 'mdi:molecule-co2' }],
    });
    const [temp, hum, co2] = $$(card, '.sensor');
    expect(temp!.querySelector('.sensor-icon')).toBeNull();
    expect(hum!.querySelector('.sensor-icon')).toBeNull();
    expect((co2!.querySelector('ha-icon.sensor-icon') as unknown as { icon: string }).icon).toBe(
      'mdi:molecule-co2',
    );
    expect(co2!.textContent.trim()).toBe('612 ppm');
    // A sensor with an icon has a gap instead of the separator.
    expect([temp, co2].map((s) => s!.classList.contains('with-icon'))).toEqual([false, true]);
    expect(co2!.querySelector('.sensor-value')?.textContent).toBe('612 ppm');

    const all = await mount({ area: 'living_room', sensor_icons: true });
    expect($$(all, '.sensor ha-state-icon.sensor-icon')).toHaveLength(2);
    expect($$(all, '.sensor').map((s) => s.textContent.trim())).toEqual(['21.5 °C', '45 %']);
  });

  it('shows several sensors as one value, with how they are combined', async () => {
    const hass = makeHass();
    hass.states['sensor.temp2'] = {
      ...stateOf(hass, 'sensor.temp'),
      entity_id: 'sensor.temp2',
      state: '19.5',
    };
    const card = await mount(
      {
        area: 'living_room',
        temperature_sensor: ['sensor.temp', 'sensor.temp2'],
        temperature_aggregate: 'min',
      },
      hass,
    );
    const [temp] = $$(card, '.sensor');
    expect(temp!.textContent.trim()).toBe('19.5 °C');
    // A missing first sensor: the icon comes from the next one.
    const icons = await mount(
      {
        area: 'living_room',
        sensor_icons: true,
        temperature_sensor: ['sensor.gone', 'sensor.temp2'],
      },
      hass,
    );
    const icon = $(icons, '.sensor ha-state-icon') as unknown as {
      stateObj: { entity_id: string };
    };
    expect(icon.stateObj.entity_id).toBe('sensor.temp2');
    expect(temp!.title).toBe('Lowest: Temperature, Temperature');
    card.hass = withState(withState(hass, 'sensor.temp', 'unavailable'), 'sensor.temp2', 'unknown');
    await card.updateComplete;
    expect($(card, '.sensor')!.textContent.trim()).toBe('—');
    expect($(card, '.sensor')!.classList.contains('unavailable')).toBe(true);
  });

  it('flows up to five sensors in one block', async () => {
    const hass = makeHass();
    hass.states['sensor.lux'] = { ...stateOf(hass, 'sensor.co2'), entity_id: 'sensor.lux' };
    hass.states['sensor.noise'] = { ...stateOf(hass, 'sensor.co2'), entity_id: 'sensor.noise' };
    const card = await mount(
      {
        name: 'Den',
        temperature_sensor: 'sensor.temp',
        humidity_sensor: 'sensor.hum',
        sensors: ['sensor.co2', 'sensor.lux', 'sensor.noise'],
      },
      hass,
    );
    expect($$(card, '.sensors')).toHaveLength(1);
    expect($$(card, '.sensors .sensor')).toHaveLength(5);
  });

  it('draws only the first four buttons, six alerts and six sensors', async () => {
    const hass = makeHass();
    const sensors = Array.from({ length: 8 }, (_, i) => `sensor.extra_${i}`);
    for (const id of sensors) hass.states[id] = { ...stateOf(hass, 'sensor.co2'), entity_id: id };
    const card = await mount(
      {
        name: 'Den',
        entities: ['light.ceiling', 'switch.fan', 'media_player.tv', 'light.lamp', 'light.extra'],
        alerts: Array.from({ length: 8 }, (_, i) => `binary_sensor.extra_${i}`),
        sensors,
      },
      hass,
    );
    expect($$(card, '.button')).toHaveLength(4);
    expect($$(card, '.button').map((b) => b.getAttribute('aria-label'))).not.toContain(
      'Entity not found: light.extra',
    );
    expect($$(card, '.alert')).toHaveLength(6);
    expect($$(card, '.sensor')).toHaveLength(6);
  });

  it('hides the last button shown always when one shown while on needs the place', async () => {
    const hass = makeHass();
    const config = {
      name: 'Den',
      entities: [
        'light.ceiling',
        'switch.fan',
        'media_player.tv',
        'light.extra',
        { entity: 'light.lamp', show: 'active' as const },
      ],
    };
    const card = await mount(config, hass);
    const labels = () => $$(card, '.button').map((b) => b.getAttribute('aria-label'));
    // light.lamp is off: the four buttons shown always fill the column.
    expect(labels()).toEqual([
      'Ceiling: on',
      'Fan plug: Unavailable',
      'TV: playing',
      'Entity not found: light.extra',
    ]);
    card.hass = withState(hass, 'light.lamp', 'on');
    await card.updateComplete;
    // The lamp turns on: it goes first and the last always-shown button gives way.
    expect(labels()).toEqual([
      'Floor lamp: on',
      'Ceiling: on',
      'Fan plug: Unavailable',
      'TV: playing',
    ]);
  });

  it('hides alerts shown only while on until they turn on', async () => {
    const hass = makeHass();
    const card = await mount(
      {
        name: 'Den',
        alerts: [
          { entity: 'binary_sensor.window', show: 'active', active: { pulse: true } },
          { entity: 'binary_sensor.motion', show: 'active' },
          'binary_sensor.update',
        ],
      },
      hass,
    );
    const labels = () => $$(card, '.alert').map((a) => a.getAttribute('aria-label'));
    // The open window goes first, before the alert shown always.
    expect(labels()).toEqual(['Alert: Window', 'Alert: Update']);
    expect(at($$(card, '.alert'), 0).classList.contains('pulse')).toBe(true);

    card.hass = withState(card.hass!, 'binary_sensor.window', 'off');
    await card.updateComplete;
    expect(labels()).toEqual(['Alert: Update']);
  });

  it('hides buttons shown only while on until the device turns on', async () => {
    const card = await mount({
      name: 'Den',
      entities: [{ entity: 'light.lamp', show: 'active' }, 'light.ceiling'],
    });
    const labels = () => $$(card, '.button').map((b) => b.getAttribute('aria-label'));
    expect(labels()).toEqual(['Ceiling: on']);

    card.hass = withState(card.hass!, 'light.lamp', 'on');
    await card.updateComplete;
    expect(labels()).toEqual(['Floor lamp: on', 'Ceiling: on']);
  });

  it('shows buttons and alerts shown only while off until they turn on', async () => {
    const card = await mount({
      name: 'Den',
      entities: ['light.ceiling', { entity: 'light.lamp', show: 'inactive' }],
      alerts: ['binary_sensor.update', { entity: 'binary_sensor.motion', show: 'inactive' }],
    });
    const buttons = () => $$(card, '.button').map((b) => b.getAttribute('aria-label'));
    const alerts = () => $$(card, '.alert').map((a) => a.getAttribute('aria-label'));
    // The lamp and motion sensor are off, so they show, first and dimmed.
    expect(buttons()).toEqual(['Floor lamp: off', 'Ceiling: on']);
    expect(alerts()).toEqual(['Motion: off', 'Alert: Update']);
    expect(at($$(card, '.alert'), 0).classList.contains('active')).toBe(false);

    card.hass = withState(withState(card.hass!, 'light.lamp', 'on'), 'binary_sensor.motion', 'on');
    await card.updateComplete;
    expect(buttons()).toEqual(['Ceiling: on']);
    expect(alerts()).toEqual(['Alert: Update']);
  });

  it('highlights inverted alerts and buttons while they are off', async () => {
    const card = await mount({
      name: 'Den',
      entities: [
        { entity: 'light.lamp', invert: true },
        { entity: 'light.ceiling', invert: true },
      ],
      alerts: [{ entity: 'binary_sensor.motion', invert: true, active: { pulse: true } }],
    });
    const buttons = $$(card, '.button');
    // The lamp is off, so it is highlighted; aria-pressed still tells the real state.
    expect(buttons.map((b) => b.classList.contains('on'))).toEqual([true, false]);
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    const alert = at($$(card, '.alert'), 0);
    expect(alert.classList.contains('active')).toBe(true);
    expect(alert.classList.contains('pulse')).toBe(true);
    expect(alert.getAttribute('aria-label')).toBe('Alert: Motion');
    expect($(card, 'ha-card')?.classList.contains('active')).toBe(true);

    card.hass = withState(card.hass!, 'binary_sensor.motion', 'on');
    await card.updateComplete;
    expect(at($$(card, '.alert'), 0).classList.contains('active')).toBe(false);
  });

  it('shows locks as alerts and buttons', async () => {
    const card = await mount({
      name: 'Hall',
      entities: ['lock.back', 'lock.front'],
      alerts: ['lock.front', { entity: 'lock.back', active: { color: 'state' } }],
    });
    const alerts = $$(card, '.alert');
    // The locked front door is off; the unlocked back door is on, in the lock color.
    expect(alerts.map((a) => a.classList.contains('active'))).toEqual([false, true]);
    expect(at(alerts, 1).getAttribute('aria-label')).toBe('Alert: Back door');
    expect(at(alerts, 1).getAttribute('style')).toContain('var(--state-lock-unlocked-color');
    const buttons = $$(card, '.button');
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    expect(at(buttons, 0).getAttribute('style')).toContain(
      '--rcp-button-on:var(--state-lock-unlocked-color, var(--rcp-accent))',
    );

    // A jammed lock is red and pulses by default.
    card.hass = withState(card.hass!, 'lock.front', 'jammed');
    await card.updateComplete;
    expect(at($$(card, '.alert'), 0).classList.contains('pulse')).toBe(true);
    expect(at($$(card, '.alert'), 0).style.getPropertyValue('--rcp-active-color')).toBe(
      'var(--rcp-alert)',
    );
  });

  it('uses a button color when one is set', async () => {
    const card = await mount({
      name: 'Den',
      entities: [{ entity: 'light.ceiling', color: 'purple' }, 'light.lamp'],
    });
    const [custom, plain] = $$(card, '.button');
    expect(custom!.getAttribute('style')).toContain('--rcp-button-on:var(--purple-color)');
    expect(plain!.getAttribute('style')).toContain('--state-light-active-color');
  });

  it('dims unavailable alerts and only colors active danger alerts', async () => {
    const hass = makeHass();
    hass.states['binary_sensor.smoke'] = {
      ...stateOf(hass, 'binary_sensor.window'),
      entity_id: 'binary_sensor.smoke',
      state: 'off',
      attributes: { friendly_name: 'Smoke', device_class: 'smoke' },
    };
    hass.states['binary_sensor.window'] = {
      ...stateOf(hass, 'binary_sensor.window'),
      state: 'unavailable',
    };
    const card = await mount(
      {
        name: 'Den',
        alerts: ['binary_sensor.smoke', 'binary_sensor.window', 'binary_sensor.gone'],
      },
      hass,
    );
    const [smoke, window, gone] = $$(card, '.alert');
    expect(smoke!.classList.contains('pulse')).toBe(false);
    expect(window!.classList.contains('unavailable')).toBe(true);
    expect(window!.getAttribute('aria-label')).toBe('Window: Unavailable');
    expect(gone!.getAttribute('aria-label')).toBe('binary_sensor.gone: Unavailable');
  });

  it('places alerts on the ring in list order, from the left', async () => {
    const hass = makeHass();
    const ids = Array.from({ length: 5 }, (_, i) => `binary_sensor.door_${i}`);
    ids.forEach(
      (id) => (hass.states[id] = { ...stateOf(hass, 'binary_sensor.window'), entity_id: id }),
    );
    const card = await mount({ name: 'Den', alerts: ['binary_sensor.motion', ...ids] }, hass);
    const badges = $$(card, '.status .alert');
    expect(badges).toHaveLength(6);
    expect(at(badges, 0).getAttribute('aria-label')).toBe('Motion: off');
    expect(badges.map((b) => [parseFloat(b.style.left), parseFloat(b.style.top)])).toEqual(
      alertRingPositions(6).map((p) => [p.x, p.y]),
    );
    expect(new Set(badges.map((b) => b.style.left)).size).toBe(6);
  });

  it('shows active alerts in their own icon, color and pulse; leaks red and pulsing', async () => {
    const hass = makeHass();
    for (const id of ['leak', 'door', 'light', 'quiet', 'smoke']) {
      hass.states[`binary_sensor.${id}`] = {
        ...stateOf(hass, 'binary_sensor.window'),
        entity_id: `binary_sensor.${id}`,
        state: id === 'quiet' ? 'off' : 'on',
        attributes: {
          device_class: id === 'leak' ? 'moisture' : id === 'smoke' ? 'smoke' : 'door',
        },
      };
    }
    const card = await mount(
      {
        name: 'Den',
        alerts: [
          'binary_sensor.window',
          'binary_sensor.leak',
          { entity: 'binary_sensor.door', active: { color: 'orange', icon: 'mdi:door-open' } },
          { entity: 'binary_sensor.light', severity: 'info' },
          { entity: 'binary_sensor.quiet', active: { pulse: true, color: 'red' } },
          { entity: 'binary_sensor.smoke', active: { color: 'state', pulse: false } },
        ],
      },
      hass,
    );
    const alerts = $$(card, '.alert');
    const look = (a: HTMLElement) =>
      [a.classList.contains('pulse') ? 'pulse' : '', a.style.getPropertyValue('--rcp-active-color')]
        .filter(Boolean)
        .join(' ');
    // Window: the card color. Leak: red and pulsing. Light: a deprecated
    // severity, still blue. Quiet: off, so dimmed. Smoke: its own color, still.
    expect(alerts.map(look)).toEqual([
      '',
      'pulse var(--rcp-alert)',
      'var(--orange-color)',
      'var(--blue-color)',
      '',
      'var(--state-binary_sensor-smoke-on-color, var(--state-binary_sensor-active-color, var(--rcp-accent)))',
    ]);
    expect(at(alerts, 0).classList.contains('colored')).toBe(false);
    expect(at(alerts, 2).classList.contains('colored')).toBe(true);
    expect((at(alerts, 2).querySelector('ha-icon') as unknown as { icon: string }).icon).toBe(
      'mdi:door-open',
    );
    // The icon while on is used only while on.
    card.hass = withState(card.hass!, 'binary_sensor.door', 'off');
    await card.updateComplete;
    expect(at($$(card, '.alert'), 2).querySelector('ha-icon')).toBeNull();
  });

  it('keeps button presses from triggering the card action', async () => {
    vi.useFakeTimers();
    const card = await mount({
      area: 'living_room',
      hold_action: { action: 'navigate', navigation_path: '/x' },
    });
    const listener = listen();
    card.addEventListener('hass-action', listener);
    const button = $(card, '.button')!;
    button.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    $(card, '.alert')!.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    vi.advanceTimersByTime(600);
    const actions = listener.mock.calls.map(
      (_, i) => actionOf(listener, i).config.hold_action?.navigation_path,
    );
    expect(actions).not.toContain('/x');
  });

  it('toggles a light on tap via hass-action', async () => {
    const card = await mount({ area: 'living_room' });
    const listener = listen();
    card.addEventListener('hass-action', listener);
    $(card, '.button')!.click();
    expect(listener).toHaveBeenCalledOnce();
    expect(actionOf(listener)).toEqual({
      action: 'tap',
      config: {
        entity: 'light.ceiling',
        tap_action: { action: 'toggle' },
        hold_action: { action: 'more-info' },
      },
    });
  });

  it('shows a group of locks as one alert, on while any is unlocked', async () => {
    const card = await mount({
      name: 'Hall',
      alerts: [{ group: ['lock.front', 'lock.back'], name: 'Locks', active: { color: 'orange' } }],
    });
    const alert = () => at($$(card, '.alert'), 0);
    expect(alert().classList.contains('active')).toBe(true);
    expect(alert().classList.contains('colored')).toBe(true);
    expect(alert().getAttribute('aria-label')).toBe('Alert: Locks (1 of 2)');

    card.hass = withState(card.hass!, 'lock.back', 'locked');
    await card.updateComplete;
    expect(alert().classList.contains('active')).toBe(false);
    expect(alert().getAttribute('aria-label')).toBe('Locks: locked');
  });

  it('toggles a group of buttons together', async () => {
    const callService = vi.fn(() => Promise.resolve());
    const card = await mount(
      { name: 'Den', entities: [{ group: ['light.lamp', 'light.ceiling'], name: 'Lights' }] },
      makeHass({ callService }),
    );
    const listener = listen();
    card.addEventListener('hass-action', listener);
    const button = () => $(card, '.button')!;
    expect(button().getAttribute('aria-label')).toBe('Lights: on (1 of 2)');
    expect(button().getAttribute('aria-pressed')).toBe('true');
    button().click();
    expect(callService).toHaveBeenLastCalledWith('homeassistant', 'turn_off', {
      entity_id: ['light.lamp', 'light.ceiling'],
    });

    card.hass = withState(card.hass!, 'light.ceiling', 'off');
    await card.updateComplete;
    button().click();
    expect(callService).toHaveBeenLastCalledWith('homeassistant', 'turn_on', {
      entity_id: ['light.lamp', 'light.ceiling'],
    });
    expect(listener).not.toHaveBeenCalled();
  });

  it('locks and unlocks a group of locks set to toggle', async () => {
    const callService = vi.fn(() => Promise.resolve());
    const card = await mount(
      {
        name: 'Hall',
        entities: [{ group: ['lock.front', 'lock.back'], tap_action: { action: 'toggle' } }],
      },
      makeHass({ callService }),
    );
    $(card, '.button')!.click();
    expect(callService).toHaveBeenLastCalledWith('lock', 'lock', {
      entity_id: ['lock.front', 'lock.back'],
    });
    card.hass = withState(card.hass!, 'lock.back', 'locked');
    await card.updateComplete;
    $(card, '.button')!.click();
    expect(callService).toHaveBeenLastCalledWith('lock', 'unlock', {
      entity_id: ['lock.front', 'lock.back'],
    });
  });

  it('opens the first member on tap of a lock group', async () => {
    const card = await mount({ name: 'Hall', entities: [{ group: ['lock.front', 'lock.back'] }] });
    const listener = listen();
    card.addEventListener('hass-action', listener);
    $(card, '.button')!.click();
    expect(actionOf(listener).config).toMatchObject({
      entity: 'lock.front',
      tap_action: { action: 'more-info' },
    });
  });

  it('shows a missing button when no group member exists', async () => {
    const card = await mount({ name: 'Den', entities: [{ group: ['light.x', 'light.y'] }] });
    expect($(card, '.button.missing')?.getAttribute('aria-label')).toBe(
      'Entity not found: light.x',
    );
  });

  it('opens more-info on hold', async () => {
    vi.useFakeTimers();
    const card = await mount({ area: 'living_room' });
    const listener = listen();
    card.addEventListener('hass-action', listener);
    const chip = $(card, '.button')!;
    chip.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(600);
    chip.click();
    expect(listener).toHaveBeenCalledOnce();
    expect(actionOf(listener).action).toBe('hold');
  });

  it('runs an alert hold action', async () => {
    vi.useFakeTimers();
    const card = await mount({
      name: 'Den',
      alerts: [{ entity: 'binary_sensor.window', hold_action: { action: 'more-info' } }],
    });
    const listener = listen();
    card.addEventListener('hass-action', listener);
    const alert = $(card, '.alert')!;
    alert.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(600);
    alert.click();
    expect(listener).toHaveBeenCalledOnce();
    expect(actionOf(listener).action).toBe('hold');
    // A press that leaves the alert is no hold.
    alert.dispatchEvent(new Event('pointerdown'));
    alert.dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(600);
    alert.click();
    expect(actionOf(listener, 1).action).toBe('tap');
  });

  it('opens alert more-info on click', async () => {
    const card = await mount({ area: 'living_room' });
    const listener = listen();
    card.addEventListener('hass-action', listener);
    $(card, '.alert')!.click();
    expect(actionOf(listener).config.tap_action).toEqual({ action: 'more-info' });
  });

  it('runs card actions from the whole card, with keyboard support', async () => {
    const plain = await mount({ area: 'living_room' });
    expect($(plain, '.container')?.getAttribute('role')).toBeNull();

    const card = await mount({
      area: 'living_room',
      tap_action: { action: 'navigate', navigation_path: '/lovelace/living' },
    });
    const header = $(card, '.container')!;
    expect(header.getAttribute('role')).toBe('button');
    expect(header.getAttribute('tabindex')).toBe('0');
    const listener = listen();
    card.addEventListener('hass-action', listener);
    header.click();
    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(listener).toHaveBeenCalledTimes(2);
    expect(actionOf(listener).config.tap_action?.navigation_path).toBe('/lovelace/living');
  });

  it('uses the latest config for actions after reconfiguring', async () => {
    const card = await mount({ name: 'Den', entities: ['light.ceiling'] });
    card.setConfig({
      type: 'custom:room-card-pro',
      name: 'Den',
      entities: [{ entity: 'light.ceiling', tap_action: { action: 'more-info' } }],
    });
    await card.updateComplete;
    const listener = listen();
    card.addEventListener('hass-action', listener);
    $(card, '.button')!.click();
    expect(actionOf(listener).config.tap_action).toEqual({ action: 'more-info' });
  });

  it('skips re-rendering for unrelated state changes', async () => {
    const card = await mount({ area: 'living_room' });
    const render = vi.spyOn(card as unknown as { render: () => unknown }, 'render');
    card.hass = withState(card.hass!, 'light.kitchen', 'off');
    await card.updateComplete;
    expect(render).not.toHaveBeenCalled();
    card.hass = withState(card.hass, 'light.lamp', 'on');
    await card.updateComplete;
    expect(render).toHaveBeenCalledOnce();
    expect($$(card, '.button.on')).toHaveLength(3);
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
    expect(() => {
      card.setConfig({ type: 'custom:room-card-pro' });
    }).toThrow("Set at least one of 'area', 'name' or 'entities'");
  });

  it('exposes card metadata', () => {
    const card = document.createElement('room-card-pro');
    expect(card.getCardSize()).toBe(3);
    expect(card.getGridOptions()).toEqual({ columns: 6, rows: 3, min_columns: 4, min_rows: 3 });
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
