import { describe, expect, it } from 'vitest';
import { languageOf, localize } from '../src/localize/localize';
import da from '../src/localize/languages/da.json';
import de from '../src/localize/languages/de.json';
import en from '../src/localize/languages/en.json';
import es from '../src/localize/languages/es.json';
import fr from '../src/localize/languages/fr.json';
import nb from '../src/localize/languages/nb.json';
import nl from '../src/localize/languages/nl.json';
import sv from '../src/localize/languages/sv.json';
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

  it.each([
    ['nb', nb],
    ['sv', sv],
    ['da', da],
    ['de', de],
    ['fr', fr],
    ['es', es],
    ['nl', nl],
  ])('%s has every English key', (_lang, dict) => {
    expect(keys(dict).sort()).toEqual(keys(en).sort());
  });

  it('translates Swedish and Danish, with regional codes', () => {
    expect(localize(makeHass({ locale: { language: 'sv' } }), 'card.alert')).toBe('Larm');
    expect(localize(makeHass({ locale: { language: 'sv-SE' } }), 'editor.section_alerts')).toBe(
      'Larm',
    );
    expect(
      localize(makeHass({ locale: { language: 'da' } }), 'card.no_area', { area: 'loft' }),
    ).toBe('Området blev ikke fundet: loft');
    expect(localize(makeHass({ locale: { language: 'da-DK' } }), 'card.alert')).toBe('Alarm');
  });

  it.each([
    ['de-DE', 'Warnung', 'Bereich nicht gefunden: loft'],
    ['fr-FR', 'Alerte', 'Pièce introuvable : loft'],
    ['es-ES', 'Alerta', 'Área no encontrada: loft'],
    ['nl-NL', 'Melding', 'Ruimte niet gevonden: loft'],
  ])('translates %s', (language, alert, noArea) => {
    const hass = makeHass({ locale: { language } });
    expect(localize(hass, 'card.alert')).toBe(alert);
    expect(localize(hass, 'card.no_area', { area: 'loft' })).toBe(noArea);
  });
});
