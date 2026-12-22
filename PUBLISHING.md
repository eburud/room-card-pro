# Publishing checklist

How this repository meets the Home Assistant Marketplace catalog review
([contributor docs](https://contributors.home-assistant.io/marketplace/guides/catalog/)).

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
