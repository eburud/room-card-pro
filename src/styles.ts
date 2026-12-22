import { css } from 'lit';

/*
 * Layout: room name and sensors top left, a large circle in the room color
 * anchored to the bottom-left corner (clipped by the card), the room icon and
 * active alerts on the circle, and round device buttons in a column on the right.
 */
export const cardStyles = css`
  :host {
    --rcp-accent: var(--amber-color, #ffc107);
    --rcp-alert: var(--error-color, #db4437);
    --rcp-button-size: 40px;
    --rcp-bubble-opacity: 30%;
    display: block;
    height: 100%;
  }

  ha-card {
    height: 100%;
    min-height: 160px;
    box-sizing: border-box;
    overflow: hidden;
    position: relative;
  }

  .container {
    position: relative;
    box-sizing: border-box;
    height: 100%;
    min-height: inherit;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    padding: 10px;
    outline: none;
  }

  .container.interactive {
    cursor: pointer;
  }

  .container:focus-visible,
  .button:focus-visible,
  .alert:focus-visible {
    box-shadow: inset 0 0 0 2px var(--primary-color);
  }

  /* Title */

  .title {
    position: relative;
    min-width: 0;
    padding: 2px 0 0 2px;
  }

  .name {
    font-size: var(--rcp-name-size, 13px);
    font-weight: var(--ha-font-weight-bold, 600);
    line-height: 1.3;
    color: var(--rcp-accent);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .secondary {
    font-size: var(--rcp-secondary-size, 10.5px);
    font-weight: var(--ha-font-weight-medium, 500);
    line-height: 1.4;
    color: var(--secondary-text-color);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sep {
    margin: 0 3px;
    opacity: 0.6;
  }

  .sensor.unavailable {
    opacity: 0.6;
  }

  .warning {
    margin-top: 4px;
    font-size: var(--ha-font-size-xs, 11px);
    color: var(--warning-color, #ffa600);
  }

  /* Bubble */

  .bubble {
    position: absolute;
    top: 39%;
    left: 0;
    height: 83%;
    aspect-ratio: 1;
    transform: translateX(-24%);
    border-radius: 50%;
    background: color-mix(in srgb, var(--rcp-accent) var(--rcp-bubble-opacity), transparent);
    color: color-mix(in srgb, var(--rcp-accent) 82%, var(--primary-text-color, #fff));
    container-type: size;
    pointer-events: none;
    transition: background-color 280ms ease;
  }

  ha-card.active .bubble {
    --rcp-bubble-opacity: 38%;
  }

  .room-icon {
    position: absolute;
    left: 55%;
    top: 44%;
    transform: translate(-50%, -50%);
    --mdc-icon-size: 32cqh;
    display: flex;
  }

  .status {
    position: absolute;
    top: 7%;
    left: 30%;
    width: 62%;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 2px 4px;
    pointer-events: auto;
  }

  /* Buttons */

  button {
    font: inherit;
    color: inherit;
    border: none;
    padding: 0;
    margin: 0;
    background: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }

  .alert {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16cqh;
    height: 16cqh;
    min-width: 18px;
    min-height: 18px;
    border-radius: 50%;
    color: color-mix(in srgb, var(--rcp-accent) 75%, var(--primary-text-color));
    --mdc-icon-size: max(14px, 13cqh);
  }

  .alert.danger {
    color: var(--rcp-alert);
  }

  .buttons {
    grid-column: 2;
    grid-row: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
    z-index: 1;
  }

  .button {
    width: var(--rcp-button-size);
    height: var(--rcp-button-size);
    flex: none;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: color-mix(in srgb, var(--primary-text-color) 7%, transparent);
    color: var(--state-inactive-color, var(--secondary-text-color));
    --mdc-icon-size: 20px;
    user-select: none;
    transition:
      background-color 180ms ease,
      color 180ms ease;
  }

  .button.on {
    background: color-mix(in srgb, var(--rcp-button-on) 30%, transparent);
    color: var(--rcp-button-on);
  }

  .button.unavailable {
    opacity: 0.45;
  }

  .button.missing {
    cursor: default;
    color: var(--warning-color, #ffa600);
    background: color-mix(in srgb, var(--warning-color, #ffa600) 18%, transparent);
  }

  @media (prefers-reduced-motion: reduce) {
    .bubble,
    .button {
      transition: none;
    }
  }
`;
