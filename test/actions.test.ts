import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GestureHandler, hasAction, runAction, type ActionKind } from '../src/actions';

describe('runAction', () => {
  it('fires a composed hass-action event', () => {
    const node = document.createElement('div');
    const listener = vi.fn();
    node.addEventListener('hass-action', listener);
    const config = { entity: 'light.a', tap_action: { action: 'toggle' } };
    runAction(node, config, 'tap');
    expect(listener).toHaveBeenCalledOnce();
    const ev = listener.mock.calls[0]?.[0] as CustomEvent;
    expect(ev.detail).toEqual({ config, action: 'tap' });
    expect(ev.bubbles && ev.composed).toBe(true);
  });

  it('does nothing for missing or none actions', () => {
    const node = document.createElement('div');
    const listener = vi.fn();
    node.addEventListener('hass-action', listener);
    runAction(node, {}, 'hold');
    runAction(node, { tap_action: { action: 'none' } }, 'tap');
    expect(listener).not.toHaveBeenCalled();
  });

  it('hasAction', () => {
    expect(hasAction(undefined)).toBe(false);
    expect(hasAction({ action: 'none' })).toBe(false);
    expect(hasAction({ action: 'navigate' })).toBe(true);
  });
});

describe('GestureHandler', () => {
  let emitted: ActionKind[];
  const make = (hasHold: boolean, hasDoubleTap: boolean): GestureHandler =>
    new GestureHandler(
      (a) => emitted.push(a),
      () => ({ hasHold, hasDoubleTap }),
    );

  beforeEach(() => {
    emitted = [];
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it('emits tap immediately without double-tap', () => {
    const g = make(false, false);
    g.pointerDown();
    g.click(new Event('click'));
    expect(emitted).toEqual(['tap']);
  });

  it('emits hold and swallows the following click', () => {
    const g = make(true, false);
    g.pointerDown();
    vi.advanceTimersByTime(600);
    g.click();
    expect(emitted).toEqual(['hold']);
    g.pointerDown();
    g.click();
    expect(emitted).toEqual(['hold', 'tap']);
  });

  it('cancels hold when the pointer leaves', () => {
    const g = make(true, false);
    g.pointerDown();
    g.pointerCancel();
    vi.advanceTimersByTime(600);
    expect(emitted).toEqual([]);
  });

  it('distinguishes tap from double-tap', () => {
    const g = make(false, true);
    g.click();
    vi.advanceTimersByTime(300);
    expect(emitted).toEqual(['tap']);
    g.click();
    g.click();
    vi.advanceTimersByTime(300);
    expect(emitted).toEqual(['tap', 'double_tap']);
  });

  it('handles Enter and Space only', () => {
    const g = make(false, false);
    g.keyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
    g.keyDown(new KeyboardEvent('keydown', { key: ' ' }));
    g.keyDown(new KeyboardEvent('keydown', { key: 'a' }));
    expect(emitted).toEqual(['tap', 'tap']);
  });

  it('dispose clears pending timers', () => {
    const g = make(true, true);
    g.pointerDown();
    g.click();
    g.dispose();
    vi.advanceTimersByTime(1000);
    expect(emitted).toEqual([]);
  });
});
