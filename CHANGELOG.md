# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses [Semantic Versioning](https://semver.org/).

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
