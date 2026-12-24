# Room Card Pro

[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-dashboard%20card-41BDF5?logo=homeassistant&logoColor=white)](https://www.home-assistant.io/)
[![Validate](https://github.com/eburud/room-card-pro/actions/workflows/validate.yaml/badge.svg)](https://github.com/eburud/room-card-pro/actions/workflows/validate.yaml)
[![CI](https://github.com/eburud/room-card-pro/actions/workflows/ci.yaml/badge.svg)](https://github.com/eburud/room-card-pro/actions/workflows/ci.yaml)
[![Release](https://img.shields.io/github/v/release/eburud/room-card-pro)](https://github.com/eburud/room-card-pro/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A compact room tile for Home Assistant dashboards. Each card shows a room's
name, temperature and humidity, a large room icon on a colored circle, the
doors, windows and motion that are active right now, and round buttons for the
room's devices.

![Room Card Pro tiles for a bathroom, a living room and a kitchen on a dark dashboard](https://raw.githubusercontent.com/eburud/room-card-pro/main/images/screenshot.png)

## Features

- **Set an area and you're done.** Point the card at an area. It finds the
  area's lights, switches, fans, covers, media players and climate devices,
  plus its temperature, humidity and CO₂ sensors and its alert sensors.
- **One-tap control.** Up to four devices are round buttons in a column on the
  right. Tap one to toggle the device, hold it to open its details. A device that is on lights
  up in its Home Assistant state color. Tap, hold and double-tap actions can
  be changed for every device and for the card itself.
- **Status at a glance.** Up to six alert sensors, such as doors, windows,
  motion and leaks, sit as icons on a ring around the room icon, filled from
  the left. They are dimmed while quiet and light up in color while on.
  Choose for each how it looks while on: its icon, a color (any color, the
  card's color or the icon's own) and whether it pulses. Leaks, smoke, gas,
  problems and jammed locks are red and pulse by default.
- **Up to six sensors.** Temperature, humidity, CO₂ and more readings, such as
  light or noise level, flow under the room name: as many as fit on the first
  line, the rest on the second. Several temperature, humidity or CO₂ sensors
  can show as one value: their average, lowest or highest.
- **Your order.** Sensors, buttons and alerts show in the order you list them.
  In the visual editor, drag them to reorder.
- **A color per room.** The room name, circle and icons use the room's color.
  The circle gets stronger while anything in the room is on.
- **Visual editor.** Set everything in the dashboard editor, including each
  button's name, icon, color and actions. YAML is optional.
- **Handles missing devices.** Unavailable devices are dimmed. A missing
  entity or area shows a clear warning instead of breaking the card.
- **Fast.** The card only redraws when one of its own entities changes.
- **Works in sections and masonry dashboards**, with keyboard and screen-reader
  support, and respects reduced-motion settings.
- **Translated** into English, Norwegian (Bokmål), Swedish, Danish, German, French, Spanish
  and Dutch.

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

## Use cases

- **A room overview.** One tile per room on a home dashboard: the
  temperature at a glance, the lights you use most, and whether a door or
  window is open.
- **A wall tablet.** Large round buttons for the room's own lights and
  devices, and a tap on the tile to open that room's dashboard.
- **Leak and smoke monitoring.** Keep leak, smoke and gas sensors out of
  sight with `show: active`. When one goes off, it appears on the ring in red
  and pulses.
- **Quick checks before you leave.** Doors, windows and motion sit dimmed on
  the ring and light up while they are open or active.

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
name: Living room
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

### More examples

A bathroom where the leak sensor shows only while it detects water, and the
extractor fan only while it runs:

```yaml
type: custom:room-card-pro
area: bathroom
color: cyan
entities:
  - light.bathroom_mirror
  - entity: fan.bathroom_extractor
    show: active
alerts:
  - binary_sensor.bathroom_window
  - entity: binary_sensor.washer_leak
    show: active
```

Your own order, with humidity before temperature and the CO₂ level first:

```yaml
type: custom:room-card-pro
area: bedroom
sensors:
  - sensor.bedroom_co2
  - sensor.bedroom_humidity
  - sensor.bedroom_temperature
```

Only the area's alerts, with your own buttons and no sensors:

```yaml
type: custom:room-card-pro
area: hallway
auto_sensors: false
entities:
  - light.hallway
  - lock.front_door
alerts:
  - entity: binary_sensor.front_door
    active:
      color: orange
  - entity: binary_sensor.hallway_motion
    active:
      color: blue
      icon: mdi:motion-sensor
```

A card without an area, for a group of devices:

```yaml
type: custom:room-card-pro
name: Garden
icon: mdi:flower
color: green
entities:
  - switch.garden_lights
  - switch.irrigation
  - entity: switch.pond_pump
    show: active
```

### Options

| Option                                                         | Type             | Default                   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------------------- | ---------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`                                                         | string           | **required**              | `custom:room-card-pro`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `area`                                                         | string           |                           | Area ID. Supplies the name, icon, devices, sensors and alerts unless you set them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `name`                                                         | string           | Area name                 | Card title.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `icon`                                                         | string           | Area icon or `mdi:home`   | Room icon.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `color`                                                        | string           | `amber`                   | Room color for the name, circle and icons: a Home Assistant color name (`blue`, `deep-purple`, ...) or any CSS color.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `temperature_sensor`                                           | string or list   | First temperature sensor  | Temperature sensor entity, or a list of them shown as one value. See [Several sensors of a kind](#several-sensors-of-a-kind).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `humidity_sensor`                                              | string or list   | First humidity sensor     | Humidity sensor entity, or a list of them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `co2_sensor`                                                   | string or list   | First CO₂ sensor          | CO₂ sensor entity (device class `carbon_dioxide`), or a list of them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `temperature_aggregate`, `humidity_aggregate`, `co2_aggregate` | string           | `avg`                     | How a list of sensors becomes one value: `avg` (average), `min` (lowest) or `max` (highest).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `sensors`                                                      | list             |                           | Extra sensors under the name, for example CO₂ or light level, in list order. They fill the first line before the second, and a card shows at most six sensors in all, counting `temperature_sensor`, `humidity_sensor` and `co2_sensor`. You can list more: the first six that exist are shown. Those three come first, unless you also list them here: then they take that place. On a narrow card, what does not fit on two lines is hidden. Items can be entity IDs or entity objects with [`icon` and `show_icon`](#sensor-icons).                                                                                                                                                   |
| `sensor_icons`                                                 | boolean          | `false`                   | Show an icon before each sensor's value. See [Sensor icons](#sensor-icons).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `entities`                                                     | list             | Devices in the area       | Device buttons from top to bottom. The card shows at most four; you can list more, and those that do not fit are hidden ([which ones](#when-an-alert-or-button-shows)). Each item is an entity ID or an [entity object](#entity-object). From an area, the first four are used.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `alerts`                                                       | list             | Alert sensors in the area | Binary sensors and locks shown as icons on a ring around the room icon, from left to right in list order. The card shows at most six; you can list more, and those that do not fit are hidden. Dimmed while off, highlighted while on (a binary sensor while `on`, a lock while it is not locked, see [Locks](#locks)), in the color set by [`active`](#when-an-alert-is-on). Set [`show: active`](#when-an-alert-or-button-shows) to show one only while it is on, or `show: inactive` only while it is off. Set [`invert: true`](#invert) to highlight one while it is off instead. Items can be entity IDs or [entity objects](#entity-object). From an area, the first six are used. |
| `auto_devices`                                                 | boolean          | `true`                    | Add the area's devices when `entities` is not set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `auto_sensors`                                                 | boolean          | `true`                    | Add the area's temperature, humidity and CO₂ sensors when `temperature_sensor`, `humidity_sensor` or `co2_sensor` is not set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `auto_alerts`                                                  | boolean          | `true`                    | Add the area's alert sensors when `alerts` is not set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `highlight_active`                                             | boolean          | `true`                    | Make the circle stronger while any device is on.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `tap_action`                                                   | [action][action] | `none`                    | Action when the card is tapped (outside the buttons).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `hold_action`                                                  | [action][action] | `none`                    | Action when the card is held.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `double_tap_action`                                            | [action][action] | `none`                    | Action when the card is double-tapped.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

The `area` option needs the area ID, not its name. You can find it in the area's URL under **Settings** > **Areas, labels & zones**.

#### Entity object

| Option              | Type             | Default                                                              | Description                                                                                                                                                  |
| ------------------- | ---------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `entity`            | string           | **required**, unless `group` is set                                  | Entity ID.                                                                                                                                                   |
| `group`             | list             |                                                                      | Several entity IDs shown as one alert or button, in place of `entity`. See [Groups](#groups).                                                                |
| `name`              | string           | Friendly name                                                        | Button tooltip and screen-reader label.                                                                                                                      |
| `icon`              | string           | State icon                                                           | Icon of the button, alert or sensor.                                                                                                                         |
| `color`             | string           | State color of the domain                                            | Button color while on: a Home Assistant color name or any CSS color.                                                                                         |
| `active`            | object           | Automatic                                                            | Alerts only: `icon`, `color` and `pulse` while the alert is on. See [When an alert is on](#when-an-alert-is-on).                                             |
| `show`              | string           | `always`                                                             | `active` shows the button only while the device is on, `inactive` only while it is off. See [When an alert or button shows](#when-an-alert-or-button-shows). |
| `invert`            | boolean          | `false`                                                              | Highlights the button while the device is off and dims it while on. See [Invert](#invert).                                                                   |
| `show_icon`         | boolean          | `sensor_icons`, or `true` when `icon` is set                         | Sensors only: show the sensor's icon before its value. See [Sensor icons](#sensor-icons).                                                                    |
| `tap_action`        | [action][action] | `toggle`, or `more-info` if not toggleable; `more-info` for an alert | Action on tap.                                                                                                                                               |
| `hold_action`       | [action][action] | `more-info`; `none` for an alert                                     | Action on hold.                                                                                                                                              |
| `double_tap_action` | [action][action] | `none`                                                               | Action on double-tap.                                                                                                                                        |

#### When an alert is on

`active` sets how an alert looks while it is on. Each setting is optional:

| `active` key | Value                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `icon`       | Icon while on, such as `mdi:door-open`. Off, the alert shows its usual icon.                                                                                                                                 |
| `color`      | `card` for the card's color, `state` for the icon's own Home Assistant state color (such as the smoke or door color in your theme), a Home Assistant color name such as `red` or `orange`, or any CSS color. |
| `pulse`      | `true` to pulse, `false` not to.                                                                                                                                                                             |

```yaml
alerts:
  - entity: binary_sensor.front_door
    active:
      icon: mdi:door-open
      color: orange
  - entity: binary_sensor.washer_leak
    active:
      pulse: false
```

Unset settings are automatic: leak, smoke, gas, carbon monoxide, problem and
safety sensors and jammed locks are red and pulse, and other alerts take the
card's color. The pulse stops if the device asks for reduced motion.

In the visual editor, open an alert's section: **Color when on**, **Pulse**
and **Icon when on** come right after **Group with**. The color list has the
card's color, the icon's own color and the Home Assistant colors, and you can
type any CSS color.

`severity` from earlier versions still works: `error` is red and pulses,
`warning` orange, `info` blue and `none` the icon's own color. `active` wins
where both set something. The visual editor turns `severity` into `active`
when you save.

#### Several sensors of a kind

`temperature_sensor`, `humidity_sensor` and `co2_sensor` each take one sensor
or a list. A list shows as one value: by default the average, rounded to the
decimals the sensors use. Set `temperature_aggregate`, `humidity_aggregate` or
`co2_aggregate` to `min` for the lowest value or `max` for the highest. Sensors
that are unavailable or not numeric are left out; the tooltip tells how the
value is made and from which sensors.

```yaml
type: custom:room-card-pro
area: living_room
temperature_sensor:
  - sensor.living_room_temperature
  - sensor.sofa_temperature
co2_sensor:
  - sensor.living_room_co2
  - sensor.desk_co2
co2_aggregate: max
```

A list keeps its place: it comes first, or where you list any of its sensors
in `sensors`. In the visual editor, pick more than one sensor in a picker, and
a dropdown appears to choose average, lowest or highest.

#### Sensor icons

Sensors show only their values by default. Set `sensor_icons: true` to put
each sensor's icon in front of its value, or turn it on for one sensor with
`show_icon: true`. Set `icon` to use another icon; that also shows it, unless
`show_icon: false` hides it. A sensor's own `show_icon` wins over
`sensor_icons`.

```yaml
type: custom:room-card-pro
area: living_room
sensor_icons: true
sensors:
  - sensor.living_room_temperature
  - entity: sensor.living_room_co2
    icon: mdi:molecule-co2
  - entity: sensor.living_room_noise
    show_icon: false
```

The temperature, humidity and CO₂ sensors take these options when you also
list them in `sensors`. In the visual editor, turn on **Show an icon before each
sensor** in the Sensors section, or open a sensor below the list to show or
change its icon.

#### Locks

A `lock` entity works as an alert and as a button.

- **As an alert** it is on while the lock is not locked: unlocked, open,
  jammed, unlocking or opening. Locked and locking are off. A jammed lock is
  red and pulses unless `active` says otherwise, and with
  `active: { color: state }` the icon takes your theme's color for the lock's
  state.
- **As a button** it is on while unlocked, in your theme's color for the
  lock's state. A tap opens the lock's more-info dialog, so a tap cannot
  unlock a door by mistake. To lock and unlock with a tap, set
  `tap_action: { action: toggle }`.

```yaml
alerts:
  - entity: lock.front_door
    active:
      color: orange
    show: active
entities:
  - entity: lock.back_door
    tap_action:
      action: toggle
```

#### Invert

Set `invert: true` on an alert or button to swap its look: it is highlighted
while off and dimmed while on. Use it where off is the state to notice, for
example a pump or freezer plug that should always run. An alert's `active`
settings then apply while it is highlighted, so an inverted alert with
`active: { color: red, pulse: true }` is red and pulses while off. An unavailable entity is never
highlighted.

`show` follows the look: with `invert`, `show: active` shows the item only
while it is highlighted, that is while it is off.

```yaml
alerts:
  - entity: binary_sensor.freezer_running
    active:
      color: red
      pulse: true
    invert: true
    show: active
entities:
  - entity: switch.pump
    invert: true
```

#### Groups

Set `group` instead of `entity` to show several entities as one alert or
button. The group is on while one or more of its members is on: a group of
locks is on while any lock is unlocked, a group of lights while any light is
on. The icon shows the state of a member that is on, and the label tells how
many are on, such as "1 of 3".

```yaml
alerts:
  - group: [lock.front_door, lock.back_door, lock.garage]
    name: Locks
    active:
      color: orange
entities:
  - group: [light.ceiling, light.floor_lamp]
    name: Lights
```

- **When on.** Without `active`, an alert group is red and pulses while one
  of its members would: a jammed lock, or a leak or other danger sensor that
  is on. With `active`, the group uses that.
- **Tap.** A tap on a button group toggles all of it: if any member is on,
  all turn off, otherwise all turn on. Locks lock and unlock the same way.
  Groups of locks and other devices that a tap does not toggle open the first
  member's more-info dialog instead; set `tap_action: { action: toggle }` to
  toggle them. An alert group's tap opens the first member's more-info.
- **Options.** `name`, `icon`, `color`, `active`, `show` and `invert` work
  as for one entity, with `invert` applied to each member. Without `name`, the
  group is named after its members.
- **Unavailable.** The group is unavailable only when all its members are.

In the visual editor, open the section of a button or alert and pick more
entities in **Group with**. The item becomes a group, with its own entity as
the first member, and keeps its place in the list. Clear **Group with** to
make it one entity again. Removing the item from the list removes the group.

#### When an alert or button shows

By default an alert is always on the ring, dimmed while it is off, and a
device button is always in the column. Set `show: active` to show one only
while it is on: an alert, for example a leak or smoke sensor that should stay
out of sight until something happens, or a
device button, for example a fan that only matters while it runs. A device is
on while it is not off, closed, idle, standby, paused, locked, docked,
unavailable or unknown.

Set `show: inactive` for the opposite: show one only while it is off, for
example a button for a pump or freezer plug that should always run, so it
appears only when it has stopped. It is dimmed while shown, like anything
that is off. Unavailable and unknown count as off, so it also appears then.

Alerts and buttons shown only while on or only while off take the first places
while they are shown, in list order, so what just happened is the first thing
you see. Those shown always follow, in list order. When there are more than
fit, the last ones shown always are hidden until there is room again.

```yaml
alerts:
  - binary_sensor.window
  - binary_sensor.motion
  - entity: binary_sensor.washer_leak
    show: active
entities:
  - light.ceiling
  - entity: fan.extractor
    show: active
```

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

| Variable                  | Default         | Controls                                                                    |
| ------------------------- | --------------- | --------------------------------------------------------------------------- |
| `--rcp-accent`            | `--amber-color` | Room color (set it with `color` instead)                                    |
| `--rcp-alert`             | `--error-color` | Color of leaks, smoke, gas and other danger alerts while on                 |
| `--rcp-pulse-duration`    | `0.5s`          | Length of one pulse of a pulsing alert                                      |
| `--rcp-alert-dim-opacity` | `0.55`          | Opacity of alert icons that are off                                         |
| `--rcp-button-size`       | `40px`          | Largest device button size; buttons shrink to fit four in the card's height |
| `--rcp-button-gap`        | `6px`           | Space between device buttons                                                |
| `--rcp-min-height`        | `184px`         | Card height in masonry dashboards                                           |
| `--rcp-bubble-opacity`    | `30%`           | Circle strength (`38%` while a device is on)                                |
| `--rcp-name-size`         | `13px`          | Room name size                                                              |
| `--rcp-secondary-size`    | `10.5px`        | Sensor line size                                                            |

A device that is on uses Home Assistant's state color for its domain, such as
`--state-light-active-color`, and falls back to the room color.

The card is designed for sections dashboards, where it takes half the width and
three rows by default. It needs at least three rows to fit four buttons. You
can make it larger in the dashboard editor.

## How the card updates

The card does not poll. Home Assistant sends the dashboard every state change,
and the card redraws only when one of its own devices, sensors or alerts
changes, or when areas, devices or entities are renamed, moved or removed. A
card that picks up devices from its area therefore shows a device you add to
the area right away, without editing the card. Changes appear as fast as Home
Assistant reports them, usually within a second.

## Known limitations

- **Four buttons, six alerts, six sensors.** A card shows at most four device
  buttons, six alerts and six sensors, counting temperature, humidity and CO₂. You
  can list more: items with `show: active` that are on and `show: inactive`
  that are off come first, then those
  shown always, and the last ones that do not fit are hidden. From an area,
  the first ones are used.
- **Two sensor lines.** On a narrow card, sensors that do not fit on two lines
  are hidden.
- **Area ID, not name.** `area` needs the area ID, such as `living_room`.
- **Editor sections need a list.** The per-button and per-alert sections in
  the visual editor appear only for devices and alerts you list. If the card
  takes them from the area, pick them in the list first.
- **At least three rows.** In sections dashboards the card needs three rows
  to fit four buttons.
- **A group shows as its first member in the editor.** In the Devices and
  Alerts lists a group has one chip, for its first member. Its section title
  tells how many entities it has. To make another member the first, remove
  the group and pick it again in the order you want.
- **Alerts are binary sensors and locks.** Only `binary_sensor` and `lock`
  entities can be alerts. A binary sensor counts as on only when its state is
  `on`, a lock when it is not locked. Locks are not added from the area.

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
