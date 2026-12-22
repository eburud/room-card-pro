# Contributing to Room Card Pro

Thanks for helping out!

## Development

Requires Node.js 22 or later.

```bash
npm install
npm run dev     # demo page with a mocked Home Assistant at /demo/
npm run check   # lint, type-check, tests with coverage, build
```

To try the card in a real Home Assistant, run `npm run watch` and copy or
symlink `dist/room-card-pro.js` into `config/www/`.

## Rules for changes

- `npm run check` must pass. Coverage must stay at 100%: add a test for new code,
  or mark a branch that only narrows types with `/* v8 ignore next */` and a comment saying why.
- New behaviour needs tests in `test/`.
- New user-facing text goes in every file in `src/localize/languages/`.
  A test fails if a language is missing a key.
- Update `README.md` for new options and `CHANGELOG.md` under _Unreleased_.

## Adding a translation

Copy `src/localize/languages/en.json` to `<language code>.json`, translate the
values, and register the file in `src/localize/localize.ts`.

## Releasing (maintainers)

1. Bump `version` in `package.json` and move _Unreleased_ in `CHANGELOG.md`
   to the new version.
2. Merge to `main`.
3. Publish a GitHub release with the tag `v<version>`. The release workflow
   checks the tag, builds the card and attaches `room-card-pro.js`.
