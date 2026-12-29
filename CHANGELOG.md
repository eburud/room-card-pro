# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.21] - 2026-12-29

### Changed

- Sensors are larger: 12px instead of 10.5px. Set `--rcp-secondary-size` to
  change it.

## [1.0.20] - 2026-12-24

### Added

- German, French, Spanish and Dutch translations.

## [1.0.19] - 2026-12-24

### Added

- Alerts take `hold_action` and `double_tap_action`, like device buttons, and
  the visual editor has both in each alert's section.

### Fixed

- The visual editor shows an alert's **Color when on**, **Pulse** and **Icon
  when on** directly in the alert's section. They were in a nested section
  that Home Assistant did not show.

## [1.0.18] - 2026-12-23

### Changed

- A sensor that shows an icon has a gap before it instead of the `|`
  separator, and its icon and value are centered vertically on the line.

## [1.0.17] - 2026-12-23

### Added

- `sensor_icons` shows an icon before each sensor's value, and a sensor's own
  `show_icon` turns its icon on or off. `icon` changes a sensor's icon. The
  visual editor has a switch for all sensors and a section per sensor.
- `co2_sensor` sets the CO₂ sensor like `temperature_sensor` and
  `humidity_sensor`. From an area, the card finds it by the `carbon_dioxide`
  device class.
- `temperature_sensor`, `humidity_sensor` and `co2_sensor` take a list of
  sensors, shown as one value. `temperature_aggregate`, `humidity_aggregate`
  and `co2_aggregate` choose the average (`avg`, the default), lowest (`min`)
  or highest (`max`). The visual editor picks several sensors of each kind.

- `active` sets an alert's icon, color and pulse while it is on. The color can
  be the card's color (`card`), the icon's own color (`state`), a Home
  Assistant color name or any CSS color. The visual editor has a **When on**
  section in each alert.

### Changed

- `active` replaces `severity`, which still works but is deprecated: `error`
  is red and pulses, `warning` orange, `info` blue and `none` the icon's own
  color. The visual editor turns it into `active` when you save. Errors now
  use the Home Assistant red, and the `--rcp-alert-warning` and
  `--rcp-alert-info` theme variables are gone. Leaks and other dangers are
  still red (`--rcp-alert`) and pulse by default.
- With `auto_sensors`, an area's CO₂ sensor now shows among the sensors,
  unless you list it in `sensors` or set `co2_sensor`.

## [1.0.16] - 2026-12-22

### Added

- `group` shows several entities as one alert or button, on while any member
  is on, for example a group of locks that is on while any lock is unlocked.
  The label tells how many members are on. A tap on a button group toggles
  all of it. In the visual editor, "Group with" in a button's or alert's
  section makes it a group.

### Changed

- Larger alert icons, with a tap area that fills each slot on the ring. An
  error's pulse grows a little less, so it does not touch its neighbors.

## [1.0.15] - 2026-12-22

### Changed

- Alerts are shown as bare icons, without the round background and the ring
  around active ones. The icons are a little larger, and an error pulses by
  growing and shrinking.

## [1.0.14] - 2026-12-22

### Added

- `invert: true` on an alert or button swaps its look: highlighted while off,
  dimmed while on. `show: active` and `show: inactive` follow the look. The
  editor has an Invert switch in each button and alert section.

## [1.0.13] - 2026-12-22

### Added

- Locks as alerts. A lock alert is on while it is not locked (unlocked, open,
  jammed, unlocking or opening). A jammed lock is an error by default, and
  `severity: none` uses the theme's color for the lock's state. The editor's
  alert list now offers locks too.
- Lock buttons use the theme's color for the lock's state.

## [1.0.12] - 2026-12-22

### Added

- `show: inactive` shows an alert or button only while it is off. Like
  `show: active`, it comes before those shown always while it is shown. The
  editor's Show menu has the new choice "Only while off".

## [1.0.11] - 2026-12-22

### Changed

- Lists with more than four devices, six alerts or six sensors are no longer
  a configuration error. The card draws as many as fit and hides the rest.
- Alerts and buttons with `show: active` that are on now come first, before
  those shown always. When there are too many, the last ones shown always
  are hidden.

## [1.0.10] - 2026-12-22

### Changed

- The README screenshot shows the bathroom leak alert, which is hidden while
  off, as an active red error.

## [1.0.9] - 2026-12-22

### Internal

- Tests cover every line and branch, and CI now requires 100% coverage.
- Simpler code for gesture targets, alert positions and the missing-area
  warning, without checks for cases that cannot happen.

## [1.0.8] - 2026-12-22

### Changed

- Configuration errors are shown in the dashboard language (English,
  Norwegian, Swedish or Danish).
- The card redraws when a device moves to another area, not only when
  entities or areas change.
- README: new sections on use cases, more examples, how the card updates and
  known limitations.

### Internal

- Stricter type checking: `noUncheckedIndexedAccess`, and ESLint's strict and
  stylistic type-aware rules.

## [1.0.7] - 2026-12-22

### Added

- Swedish and Danish translations.
- New `show` option for an alert: `always` (the default) keeps it on the
  ring, dimmed while off; `active` shows it only while it is on, for example
  to keep leak or smoke sensors out of sight until something happens. It
  works with every severity. Alerts shown always take the first places on
  the ring, so they never move; the others fill the places after them. Set it
  in each alert's section in the visual editor.
- The same `show` option for a device button: `active` shows the button only
  while the device is on. Buttons shown always keep the top places; the others
  fill the places below them. Set it in each button's section in the visual
  editor.

### Removed

- `auto_entities`. Use `auto_devices`, `auto_sensors` and `auto_alerts`
  instead. A card that still has `auto_entities` ignores it.

## [1.0.6] - 2026-12-22

### Changed

- The visual editor has separate Devices and Alerts sections instead of one
  shared section.

## [1.0.5] - 2026-12-22

### Added

- New alert severity `none`: while on, the alert uses Home Assistant's own
  color for its kind of sensor (such as the smoke or door color in your
  theme) instead of red, orange or blue, and does not pulse. A leak or smoke
  sensor set to `none` is no longer shown as an error.

## [1.0.4] - 2026-12-22

### Added

- Each device button can be set up in the visual editor: open its section
  under the device list to set its name, icon, color and tap, hold and
  double-tap actions. The settings follow the button when you reorder.
- New `color` option for a button: its color while on. Without it, the
  button uses Home Assistant's state color for its domain.
- Adding devices, sensors and alerts from the area are three separate
  settings: `auto_devices`, `auto_sensors` and `auto_alerts`, each in its own
  section of the visual editor. `auto_entities` from older versions still
  sets all three, and the editor replaces it when you save.
- New `severity` option for an alert: `error` (red, pulsing every 0.5 s),
  `warning` (orange) or `info` (blue) while it is on. Leaks, smoke, gas and
  other danger sensors are errors by default; other alerts keep the room
  color. Set it in the visual editor in each alert's section, which also
  has its name, icon and tap action. The pulse respects reduced motion.

## [1.0.3] - 2026-12-22

### Changed

- Sensors flow like text: as many as fit go on the first line, the rest on the
  second. A card can now have six sensors in all.
- Alerts always show as icons: dimmed while off, highlighted with a ring while
  on. They fill the ring from the left, in list order. Only active danger
  alerts (leak, smoke, gas, problem) are red.
- Sensors, buttons and alerts can be reordered by dragging in the visual
  editor. A temperature or humidity sensor that is also listed in `sensors`
  shows at that place.

### Breaking

- `alerts` can have at most six sensors, since all of them are now shown. A
  longer list is a configuration error. From an area, the first six are used.

## [1.0.2] - 2026-12-22

### Changed

- Sensors show on up to two lines, two per line, and a card has at most four
  sensors in all (temperature, humidity and `sensors` together). More is a
  configuration error.
- The device button column is sized for four buttons, which shrink to fit
  the card's height. A card has at most four devices; from an area, the first
  four are used.
- Alert badges sit on a ring around the room icon, with room for six. The
  room icon is centered in the circle.
- Cards are 184 px tall in masonry dashboards and need at least three rows in
  sections dashboards.

## [1.0.1] - 2026-12-22

### Changed

- New compact tile layout: room name and sensors top left, a large circle in
  the room color with the room icon bottom left, and round device buttons in a
  column on the right.
- Active alerts show as icons on the circle. Leaks, smoke, gas and problems
  show in the alert color.
- A device that is on uses Home Assistant's state color for its domain.
- The whole card, not only the title, runs the card's tap, hold and
  double-tap actions.
- Sensors show as one line, for example `18.5 °C | 76 %`. An unavailable
  sensor shows `—`.
- The card asks sections dashboards for 6 columns by 3 rows.

### Removed

- `show_entity_names`, `show_entity_states` and the per-entity `show_state`
  options, and the "N on" counter. Existing configurations still load; these
  options are ignored.
- The `--rcp-radius` theme variable.

## [1.0.0] - 2026-12-21

### Added

- Room card with area discovery for devices, climate sensors and alerts.
- Tap, hold and double-tap actions for the card and each device.
- Visual editor.
- Active-room highlight, accent colors and theme variables.
- Warnings for missing areas and entities; dimmed unavailable devices.
- English and Norwegian (Bokmål) translations.
