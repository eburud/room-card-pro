import { DOUBLE_TAP_WINDOW_MS, HOLD_DELAY_MS } from './const';
import type { ActionConfig, HomeAssistant } from './types';

export type ActionKind = 'tap' | 'hold' | 'double_tap';

export interface ActionTarget {
  entity?: string;
  /** A group's members: its toggle acts on all of them. */
  group?: string[];
  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
}

export function fireEvent(node: EventTarget, type: string, detail: unknown): void {
  node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
}

/** Hands the action to Home Assistant's built-in action handler. */
export function runAction(node: EventTarget, config: ActionTarget, action: ActionKind): void {
  const actionConfig = config[`${action}_action`];
  if (!actionConfig || actionConfig.action === 'none') return;
  fireEvent(node, 'hass-action', { config, action });
}

/**
 * Toggles a group together: off (or locked) if any member is on, else all on
 * (or unlocked). Locks use the lock services, everything else Home
 * Assistant's own turn_on and turn_off.
 */
export function toggleGroup(hass: HomeAssistant, ids: string[], anyOn: boolean): void {
  const locks = ids.every((id) => id.startsWith('lock.'));
  const [domain, service] = locks
    ? ['lock', anyOn ? 'lock' : 'unlock']
    : ['homeassistant', anyOn ? 'turn_off' : 'turn_on'];
  void hass.callService?.(domain, service, { entity_id: ids });
}

export function hasAction(config?: ActionConfig): boolean {
  return !!config && config.action !== 'none';
}

/**
 * Turns pointer/keyboard input into tap, hold and double-tap actions.
 * One instance serves one interactive element.
 */
export class GestureHandler {
  private holdTimer?: ReturnType<typeof setTimeout>;
  private tapTimer?: ReturnType<typeof setTimeout>;
  private held = false;

  constructor(
    private readonly emit: (action: ActionKind) => void,
    private readonly options: () => { hasHold: boolean; hasDoubleTap: boolean },
  ) {}

  pointerDown = (): void => {
    this.held = false;
    if (!this.options().hasHold) return;
    this.clearHold();
    this.holdTimer = setTimeout(() => {
      this.held = true;
      this.emit('hold');
    }, HOLD_DELAY_MS);
  };

  pointerCancel = (): void => {
    this.clearHold();
  };

  click = (ev?: Event): void => {
    ev?.stopPropagation();
    this.clearHold();
    if (this.held) {
      this.held = false;
      return;
    }
    if (!this.options().hasDoubleTap) {
      this.emit('tap');
      return;
    }
    if (this.tapTimer) {
      clearTimeout(this.tapTimer);
      this.tapTimer = undefined;
      this.emit('double_tap');
      return;
    }
    this.tapTimer = setTimeout(() => {
      this.tapTimer = undefined;
      this.emit('tap');
    }, DOUBLE_TAP_WINDOW_MS);
  };

  keyDown = (ev: KeyboardEvent): void => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    // Keys pressed on a focused child (such as a device button) belong to that child.
    if (ev.target !== ev.currentTarget) return;
    ev.preventDefault();
    ev.stopPropagation();
    this.emit('tap');
  };

  dispose(): void {
    this.clearHold();
    if (this.tapTimer) clearTimeout(this.tapTimer);
    this.tapTimer = undefined;
  }

  private clearHold(): void {
    if (this.holdTimer) clearTimeout(this.holdTimer);
    this.holdTimer = undefined;
  }
}
