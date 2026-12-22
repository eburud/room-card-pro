import { describe, expect, it } from 'vitest';
import { languageOf, localize } from '../src/localize/localize';
import en from '../src/localize/languages/en.json';
import nb from '../src/localize/languages/nb.json';
import { makeHass } from './fixtures';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('localize', () => {
  it('translates with parameters', () => {
    expect(localize(makeHass(), 'card.no_area', { area: 'attic' })).toBe('Area not found: attic');
    expect(
      localize(makeHass({ locale: { language: 'nb' } }), 'card.no_area', { area: 'loft' }),
    ).toBe('Fant ikke området: loft');
  });

  it('falls back to base language, English and key', () => {
    expect(localize(makeHass({ locale: { language: 'nb-NO' } }), 'card.alert')).toBe('Varsel');
    expect(localize(makeHass({ locale: { language: 'xx' } }), 'card.alert')).toBe('Alert');
    expect(localize(undefined, 'card.missing.key')).toBe('card.missing.key');
    expect(localize(undefined, 'card')).toBe('card');
  });

  it('leaves unknown placeholders', () => {
    expect(localize(undefined, 'card.no_area')).toBe('Area not found: {area}');
  });

  it('reads language from locale or legacy property', () => {
    expect(languageOf({ states: {}, language: 'NB' })).toBe('nb');
    expect(languageOf(undefined)).toBe('en');
  });

  it('every language has every English key', () => {
    expect(keys(nb).sort()).toEqual(keys(en).sort());
  });
});
