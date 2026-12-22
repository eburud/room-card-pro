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
    --rcp-alert-warning: var(--warning-color, #ff9800);
    --rcp-alert-info: var(--info-color, #039be5);
    --rcp-button-size: 40px;
    --rcp-button-gap: 6px;
    --rcp-bubble-opacity: 30%;
    display: block;
    height: 100%;
  }

  ha-card {
    height: 100%;
    min-height: var(--rcp-min-height, 184px);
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
    /* Lets the button column size itself from the card height (cqh). */
    container-type: size;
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
    --rcp-sep-width: 9px;
    /* Two lines at most. The separator that starts a line sits in the
       negative margin of .sensors and is clipped here. */
    max-height: 2.8em;
    overflow: hidden;
  }

  .sensors {
    display: flex;
    flex-wrap: wrap;
    margin-left: calc(-1 * var(--rcp-sep-width));
  }

  .sensor {
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sensor::before {
    content: '|';
    display: inline-block;
    width: var(--rcp-sep-width);
    text-align: center;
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
    transform: translateX(-20%);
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

  /* Centered in the circle, so the alert ring runs evenly around it. */
  .room-icon {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    --mdc-icon-size: 32cqh;
    display: flex;
  }

  /* Alert badges sit on a ring that shares the circle's center. */
  .status {
    position: absolute;
    inset: 0;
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

  /* Sized so six fit on the ring: badges are 15% of the circle, 17% apart. */
  .alert {
    position: absolute;
    transform: translate(-50%, -50%);
    display: flex;
    align-items: center;
    justify-content: center;
    width: max(20px, 15cqh);
    height: max(20px, 15cqh);
    border-radius: 50%;
    pointer-events: auto;
    /* Inactive: dimmed. */
    color: color-mix(in srgb, var(--rcp-accent) 45%, var(--secondary-text-color, #9e9e9e));
    background: color-mix(
      in srgb,
      var(--rcp-accent) 10%,
      var(--ha-card-background, var(--card-background-color, #1c1c1c))
    );
    opacity: var(--rcp-alert-dim-opacity, 0.55);
    transition:
      opacity 0.2s,
      background 0.2s,
      color 0.2s;
    --mdc-icon-size: max(12px, 10cqh);
  }

  .alert.unavailable {
    opacity: 0.3;
  }

  /* Active: full color, stronger fill and a thin ring. */
  .alert.active {
    opacity: 1;
    color: color-mix(in srgb, var(--rcp-accent) 85%, var(--primary-text-color, #fff));
    background: color-mix(
      in srgb,
      var(--rcp-accent) 40%,
      var(--ha-card-background, var(--card-background-color, #1c1c1c))
    );
    box-shadow: 0 0 0 1.5px var(--rcp-accent);
  }

  /* Severity colors while on: error red, warning orange, info blue, and
     none in the icon's own Home Assistant state color. */
  .alert.error {
    --rcp-severity: var(--rcp-alert);
  }

  .alert.warning {
    --rcp-severity: var(--rcp-alert-warning);
  }

  .alert.info {
    --rcp-severity: var(--rcp-alert-info);
  }

  .alert.state-color {
    --rcp-severity: var(--rcp-state-color);
  }

  .alert.error,
  .alert.warning,
  .alert.info,
  .alert.state-color {
    color: var(--rcp-severity);
    background: color-mix(
      in srgb,
      var(--rcp-severity) 35%,
      var(--ha-card-background, var(--card-background-color, #1c1c1c))
    );
    box-shadow: 0 0 0 1.5px var(--rcp-severity);
  }

  /* Errors pulse: one beat every 0.5 s. */
  .alert.error {
    animation: rcp-pulse var(--rcp-pulse-duration, 0.5s) ease-in-out infinite;
  }

  @keyframes rcp-pulse {
    0%,
    100% {
      scale: 1;
      box-shadow:
        0 0 0 1.5px var(--rcp-severity),
        0 0 0 0 color-mix(in srgb, var(--rcp-severity) 70%, transparent);
    }
    50% {
      scale: 1.12;
      box-shadow:
        0 0 0 1.5px var(--rcp-severity),
        0 0 0 5px color-mix(in srgb, var(--rcp-severity) 0%, transparent);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .alert.error {
      animation: none;
    }
  }

  /* Room for four buttons: each gets a quarter of the height, capped. */
  .buttons {
    grid-column: 2;
    grid-row: 1;
    display: flex;
    flex-direction: column;
    gap: var(--rcp-button-gap);
    z-index: 1;
  }

  .button {
    /* 100cqh is the content height, already without the card padding. */
    --rcp-button-fit: calc((100cqh - 3 * var(--rcp-button-gap)) / 4);
    width: clamp(28px, var(--rcp-button-fit), var(--rcp-button-size));
    height: clamp(28px, var(--rcp-button-fit), var(--rcp-button-size));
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
