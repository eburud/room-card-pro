# Publishing checklist

How this repository meets the Home Assistant Marketplace catalog review
([contributor docs](https://contributors.home-assistant.io/marketplace/guides/catalog/)).

The Marketplace has no bronze, silver or gold levels for dashboard cards.
Those levels belong to the
[integration quality scale](https://www.home-assistant.io/docs/quality_scale/).
The second table shows how this card meets the bronze and silver rules that
make sense for a card.

## Catalog review

| Check            | Status | Where                                                                 |
| ---------------- | ------ | --------------------------------------------------------------------- |
| HACS validation  | ✅     | `.github/workflows/validate.yaml` (`hacs/action`, `category: plugin`) |
| HACS manifest    | ✅     | `hacs.json` with `name`, `filename`, `homeassistant`                  |
| Releases         | ⏳     | Publish release `v1.0.0`; `release.yaml` attaches `room-card-pro.js`  |
| Images in README | ✅     | `images/screenshot.png`, linked with an absolute URL                  |
| Repository       | ⏳     | Set a description and topics, and turn on issues (see below)          |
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

## Steps to publish

1. Create the public GitHub repository `room-card-pro` on your personal account.
2. Replace `OWNER` with your GitHub user name in `README.md`, `SECURITY.md`,
   `package.json`, `.github/CODEOWNERS` and `src/room-card-pro.ts`.
3. Push `main`. Check that the **Validate** and **CI** workflows pass.
4. In the repository settings, add a description, turn on issues, and add the
   topics `home-assistant`, `lovelace`, `dashboard`, `custom-card`,
   `home-assistant-marketplace` and `hacs`.
5. Publish a GitHub release with the tag `v1.0.0` (a tag alone is not enough).
   Check that `room-card-pro.js` is attached to it.
6. Fork [`hacs/default`](https://github.com/hacs/default), branch from `master`,
   and add `OWNER/room-card-pro` to the `plugin` file in alphabetical order.
7. Open the pull request from your personal account and fill in the whole
   template, with links to the release and a passing Validate run.

Reviews can take months. Users can install the card meanwhile with
**Settings** > **Marketplace** > **Add from link**, or the My Home Assistant
badge in the README.
