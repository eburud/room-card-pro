# Publishing checklist

How this repository meets the Home Assistant Marketplace catalog review
([contributor docs](https://contributors.home-assistant.io/marketplace/guides/catalog/)).

The Marketplace has no bronze, silver or gold levels for dashboard cards.
Those levels belong to the
[integration quality scale](https://www.home-assistant.io/docs/quality_scale/).
The second table shows how this card meets the bronze, silver, gold and
platinum rules, applied to what they mean for a card. Rules about things a
card does not have (config entries, devices, Python dependencies) are listed
as not applicable.

## Catalog review

| Check            | Status | Where                                                                 |
| ---------------- | ------ | --------------------------------------------------------------------- |
| HACS validation  | ✅     | `.github/workflows/validate.yaml` (`hacs/action`, `category: plugin`) |
| HACS manifest    | ✅     | `hacs.json` with `name`, `filename`, `homeassistant`                  |
| Releases         | ✅     | Full GitHub releases; `release.yaml` attaches `room-card-pro.js`      |
| Images in README | ✅     | `images/screenshot.png`, linked with an absolute URL                  |
| Repository       | ✅     | Description, topics and issues are set                                |
| Owner            | ⏳     | Submit the PR from your personal account                              |
| Archived         | ✅     | Not archived                                                          |
| Dashboard JS     | ✅     | `room-card-pro.js` matches the repository name                        |

## Quality scale rules, applied to a card

| Rule (tier)                                  | How the card meets it                                           |
| -------------------------------------------- | --------------------------------------------------------------- |
| UI setup (bronze)                            | Visual editor built on `ha-form` with native selectors          |
| Docs: description, install, removal (bronze) | README                                                          |
| Docs: configuration options (silver)         | Options tables in the README                                    |
| Code owner (silver)                          | `.github/CODEOWNERS`                                            |
| Test coverage above 95% (silver)             | Vitest; CI fails below 95% lines                                |
| Entity unavailable (silver)                  | Unavailable devices are dimmed and labelled                     |
| Clear errors (silver)                        | Readable config errors; warnings for missing areas and entities |
| Clean unload (silver)                        | Timers and handlers are released when the card is removed       |
| Efficient updates (silver)                   | Re-renders only when the card's own entities change             |
| Discovery (gold)                             | Finds devices, sensors and alerts from the area (`auto_*`)      |
| Docs: data update (gold)                     | README, "How the card updates"                                  |
| Docs: examples (gold)                        | README, "Usage" and "More examples"                             |
| Docs: known limitations (gold)               | README, "Known limitations"                                     |
| Docs: supported devices (gold)               | README, what the area adds automatically                        |
| Docs: supported functions (gold)             | Options tables in the README                                    |
| Docs: troubleshooting (gold)                 | README, "Troubleshooting"                                       |
| Docs: use cases (gold)                       | README, "Use cases"                                             |
| Dynamic devices (gold)                       | Redraws when areas, devices or entities change                  |
| Entity category (gold)                       | Diagnostic and configuration entities are not added             |
| Entity device class (gold)                   | Device classes pick alerts and their default severity           |
| Entity disabled by default (gold)            | Hidden entities are not added; disabled ones never reach it     |
| Entity translations (gold)                   | Names and states come from Home Assistant                       |
| Exception translations (gold)                | Config errors in the dashboard language (`error.*` keys)        |
| Icon translations (gold)                     | State icons from Home Assistant unless an icon is set           |
| Reconfiguration (gold)                       | Everything can be changed in the visual editor                  |
| Repair issues (gold)                         | Warnings in the card for missing areas and entities             |
| Stale devices (gold)                         | Removed entities show "Entity not found"; area lists drop them  |
| Devices, diagnostics (gold)                  | Not applicable: a card creates no devices                       |
| Async dependency (platinum)                  | Only runtime dependency is Lit; the editor loads on demand      |
| Strict typing (platinum)                     | `strict` and `noUncheckedIndexedAccess`; strict type-aware lint |
| Inject web session (platinum)                | Not applicable: the card makes no network requests              |

## Steps to publish

1. Create the public GitHub repository `eburud/room-card-pro`.
2. Push `main`. Check that the **Validate** and **CI** workflows pass.
3. In the repository settings, add a description, turn on issues, and add the
   topics `home-assistant`, `lovelace`, `dashboard`, `custom-card`,
   `home-assistant-marketplace` and `hacs`.
4. Publish a GitHub release with the tag `v1.0.0` (a tag alone is not enough).
   Check that `room-card-pro.js` is attached to it.
5. Fork [`hacs/default`](https://github.com/hacs/default), branch from `master`,
   and add `eburud/room-card-pro` to the `plugin` file in alphabetical order.
6. Open the pull request from your personal account and fill in the whole
   template, with links to the release and a passing Validate run.

Reviews can take months. Users can install the card meanwhile with
**Settings** > **Marketplace** > **Add from link**, or the My Home Assistant
badge in the README.
