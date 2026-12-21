import { css } from 'lit';

export const cardStyles = css`
  :host {
    --rcp-accent: var(--state-light-active-color, var(--amber-color, #ffc107));
    --rcp-alert: var(--error-color, #db4437);
    --rcp-radius: var(--ha-card-border-radius, 12px);
    display: block;
  }

  ha-card {
    height: 100%;
    box-sizing: border-box;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    transition: background-color 280ms ease;
  }

  ha-card.active {
    background: color-mix(
      in srgb,
      var(--rcp-accent) 12%,
      var(--ha-card-background, var(--card-background-color, #fff))
    );
  }

  .header {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    border-radius: calc(var(--rcp-radius) - 4px);
    outline: none;
  }

  .header.interactive {
    cursor: pointer;
  }

  .header:focus-visible,
  .chip:focus-visible,
  .alert:focus-visible {
    box-shadow: 0 0 0 2px var(--primary-color);
  }

  .room-icon {
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--rcp-accent);
    background: color-mix(in srgb, var(--rcp-accent) 18%, transparent);
    transition:
      background-color 280ms ease,
      color 280ms ease;
  }

  ha-card.active .room-icon {
    color: var(--text-primary-color, #fff);
    background: var(--rcp-accent);
  }

  .info {
    flex: 1;
    min-width: 0;
  }

  .name {
    font-size: var(--ha-font-size-l, 16px);
    font-weight: var(--ha-font-weight-medium, 500);
    line-height: 1.3;
    color: var(--primary-text-color);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .secondary {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
    font-size: var(--ha-font-size-s, 12px);
    color: var(--secondary-text-color);
  }

  .sensor {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    white-space: nowrap;
  }

  .sensor ha-icon,
  .sensor ha-state-icon {
    --mdc-icon-size: 16px;
  }

  .sensor.unavailable {
    opacity: 0.6;
  }

  .count {
    color: var(--rcp-accent);
    font-weight: var(--ha-font-weight-medium, 500);
  }

  .alerts {
    display: flex;
    gap: 4px;
    flex: none;
  }

  button {
    font: inherit;
    color: inherit;
    border: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .alert {
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--rcp-alert);
    background: color-mix(in srgb, var(--rcp-alert) 18%, transparent);
    --mdc-icon-size: 18px;
    animation: pulse 2s ease-in-out infinite;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    max-width: 100%;
    padding: 0 12px 0 8px;
    border-radius: 18px;
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.12));
    color: var(--primary-text-color);
    font-size: var(--ha-font-size-s, 13px);
    --mdc-icon-size: 20px;
    user-select: none;
    transition:
      background-color 180ms ease,
      color 180ms ease;
  }

  .chip ha-state-icon,
  .chip ha-icon {
    color: var(--state-inactive-color, var(--secondary-text-color));
  }

  .chip.on {
    background: color-mix(in srgb, var(--rcp-accent) 22%, transparent);
  }

  .chip.on ha-state-icon,
  .chip.on ha-icon {
    color: var(--rcp-accent);
  }

  .chip.unavailable {
    opacity: 0.5;
  }

  .chip.missing {
    background: color-mix(in srgb, var(--warning-color, #ffa600) 18%, transparent);
    cursor: default;
  }

  .chip.missing ha-icon {
    color: var(--warning-color, #ffa600);
  }

  .chip-name,
  .chip-state {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .chip-state {
    color: var(--secondary-text-color);
  }

  .warning {
    padding: 8px 12px;
    border-radius: 8px;
    color: var(--primary-text-color);
    background: color-mix(in srgb, var(--warning-color, #ffa600) 20%, transparent);
    font-size: var(--ha-font-size-s, 13px);
  }

  @keyframes pulse {
    50% {
      background: color-mix(in srgb, var(--rcp-alert) 32%, transparent);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    ha-card,
    .room-icon,
    .chip {
      transition: none;
    }
    .alert {
      animation: none;
    }
  }
`;
