# Room Card Pro

[![Validate](https://github.com/eburud/room-card-pro/actions/workflows/validate.yaml/badge.svg)](https://github.com/eburud/room-card-pro/actions/workflows/validate.yaml)
[![CI](https://github.com/eburud/room-card-pro/actions/workflows/ci.yaml/badge.svg)](https://github.com/eburud/room-card-pro/actions/workflows/ci.yaml)
[![Release](https://img.shields.io/github/v/release/eburud/room-card-pro)](https://github.com/eburud/room-card-pro/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A room summary card for Home Assistant dashboards. One card shows a room's
temperature and humidity, the devices you can tap, and the doors, windows and
leaks that need your attention.

![Room Card Pro showing a living room and a bedroom](https://raw.githubusercontent.com/eburud/room-card-pro/main/images/screenshot.png)

## Features

- **Set an area and you're done.** Point the card at an area. It finds the
  area's lights, switches, fans, covers, media players and climate devices,
  plus its temperature and humidity sensors and its alert sensors.
- **One-tap control.** Tap a device to toggle it. Hold it to open its details.
  Tap, hold and double-tap actions can be changed for every device and for the
  card itself.
- **Alerts that stand out.** Open doors and windows, motion, leaks, smoke and
  gas show as a red badge while they are on.
- **Highlights the room when it's in use.** The card is tinted in its accent
  color while anything in it is on, and shows how many devices are on.
- **Visual editor.** Set everything in the dashboard editor. YAML is optional.
- **Handles missing devices.** Unavailable devices are dimmed. A missing
  entity or area shows a clear warning instead of breaking the card.
- **Fast.** The card only redraws when one of its own entities changes.
- **Works in sections and masonry dashboards**, with keyboard and screen-reader
  support, and respects reduced-motion settings.
- **Translated** into English and Norwegian (Bokmål).

<!-- ha-marketplace:exclude-start -->

## Installation

### Home Assistant Marketplace (recommended)

Requires Home Assistant 2026.11 or later.

[![Open your Home Assistant instance and add this repository to the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=eburud&repository=room-card-pro&category=plugin)

1. Go to **Settings** > **Marketplace** and search for **Room Card Pro**.
   If it is not listed yet, select **Add from link** and enter
   `eburud/room-card-pro`.
2. Select **Install**. The Marketplace adds the dashboard resource for you.
3. Refresh your browser.

### Manual

1. Download `room-card-pro.js` from the
   [latest release](https://github.com/eburud/room-card-pro/releases/latest).
2. Copy it to `config/www/community/room-card-pro/room-card-pro.js`.
3. Go to **Settings** > **Dashboards** > **⋮** > **Resources** and add
   `/local/community/room-card-pro/room-card-pro.js` as a **JavaScript module**.
4. Refresh your browser.

<!-- ha-marketplace:exclude-end -->

## Usage

Edit a dashboard, select **Add card**, and pick **Room Card Pro**. The editor
starts with your first area.

The smallest configuration is just an area:

```yaml
type: custom:room-card-pro
area: living_room
```

A fully configured card:

```yaml
type: custom:room-card-pro
area: living_room
name: Lounge
icon: mdi:sofa
color: amber
temperature_sensor: sensor.living_room_temperature
humidity_sensor: sensor.living_room_humidity
sensors:
  - sensor.living_room_co2
entities:
  - light.ceiling
  - entity: light.floor_lamp
    name: Lamp
  - entity: media_player.tv
    show_state: true
  - entity: cover.blinds
    tap_action:
      action: more-info
alerts:
  - binary_sensor.balcony_door
  - entity: binary_sensor.window
    icon: mdi:window-open-variant
tap_action:
  action: navigate
  navigation_path: /dashboard-home/living-room
```

### Options

| Option               | Type             | Default                   | Description                                                                               |
| -------------------- | ---------------- | ------------------------- | ----------------------------------------------------------------------------------------- |
| `type`               | string           | **required**              | `custom:room-card-pro`                                                                    |
| `area`               | string           |                           | Area ID. Supplies the name, icon, devices, sensors and alerts unless you set them.        |
| `name`               | string           | Area name                 | Card title.                                                                               |
| `icon`               | string           | Area icon or `mdi:home`   | Room icon.                                                                                |
| `color`              | string           | `amber`                   | Accent color: a Home Assistant color name (`blue`, `deep-purple`, ...) or any CSS color.  |
| `temperature_sensor` | string           | First temperature sensor  | Temperature sensor entity.                                                                |
| `humidity_sensor`    | string           | First humidity sensor     | Humidity sensor entity.                                                                   |
| `sensors`            | list             |                           | Extra sensors shown next to the temperature.                                              |
| `entities`           | list             | Devices in the area       | Device chips. Each item is an entity ID or an [entity object](#entity-object).            |
| `alerts`             | list             | Alert sensors in the area | Binary sensors shown as a badge while they are `on`.                                      |
| `auto_entities`      | boolean          | `true`                    | Fill in `entities`, `alerts` and the climate sensors from the area when they are not set. |
| `show_entity_names`  | boolean          | `true`                    | Show names on the device chips.                                                           |
| `show_entity_states` | boolean          | `false`                   | Show states on the device chips.                                                          |
| `highlight_active`   | boolean          | `true`                    | Tint the card while any device is on.                                                     |
| `tap_action`         | [action][action] | `none`                    | Action when the card title is tapped.                                                     |
| `hold_action`        | [action][action] | `none`                    | Action when the card title is held.                                                       |
| `double_tap_action`  | [action][action] | `none`                    | Action when the card title is double-tapped.                                              |

The `area` option needs the area ID, not its name. You can find it in the area's URL under **Settings** > **Areas, labels & zones**.

#### Entity object

| Option              | Type             | Default                                    | Description                  |
| ------------------- | ---------------- | ------------------------------------------ | ---------------------------- |
| `entity`            | string           | **required**                               | Entity ID.                   |
| `name`              | string           | Friendly name                              | Chip label.                  |
| `icon`              | string           | State icon                                 | Chip icon.                   |
| `show_state`        | boolean          | `show_entity_states`                       | Show the state on this chip. |
| `tap_action`        | [action][action] | `toggle`, or `more-info` if not toggleable | Action on tap.               |
| `hold_action`       | [action][action] | `more-info`                                | Action on hold.              |
| `double_tap_action` | [action][action] | `none`                                     | Action on double-tap.        |

What the area adds automatically:

- **Devices:** `light`, `switch`, `fan`, `cover`, `media_player`, `climate`,
  `humidifier` and `vacuum` entities.
- **Alerts:** `binary_sensor` entities with the device class `door`,
  `garage_door`, `window`, `opening`, `motion`, `occupancy`, `presence`,
  `moisture`, `smoke`, `gas`, `carbon_monoxide`, `problem` or `safety`.
- Hidden entities and diagnostic or configuration entities are skipped.

### Theming

The card follows your Home Assistant theme. You can also set these CSS
variables in a theme or with card-mod:

| Variable       | Default                                            |
| -------------- | -------------------------------------------------- |
| `--rcp-accent` | `--state-light-active-color`, then `--amber-color` |
| `--rcp-alert`  | `--error-color`                                    |
| `--rcp-radius` | `--ha-card-border-radius`                          |

## Removal

1. Remove every Room Card Pro card from your dashboards.
2. Go to **Settings** > **Marketplace**, open **Room Card Pro** and select
   **Remove**. For a manual install, delete the resource under
   **Settings** > **Dashboards** > **Resources** and delete
   `config/www/community/room-card-pro/`.
3. Refresh your browser.

## Troubleshooting

- **"Custom element doesn't exist: room-card-pro"**: the resource is not
  loaded. Check **Settings** > **Dashboards** > **Resources**, then clear your
  browser cache.
- **"Area not found"**: `area` must be the area ID, for example `living_room`.
- **"Entity not found"**: the entity was renamed or removed. Edit the card and
  pick it again.
- The browser console shows the installed version as `ROOM-CARD-PRO x.y.z`.
  Include it when you report a bug.

## Contributing

Bug reports, translations and pull requests are welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)

[action]: https://www.home-assistant.io/dashboards/actions/
