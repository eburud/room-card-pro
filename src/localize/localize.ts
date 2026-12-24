import type { HomeAssistant } from '../types';
import da from './languages/da.json';
import de from './languages/de.json';
import en from './languages/en.json';
import es from './languages/es.json';
import fr from './languages/fr.json';
import nb from './languages/nb.json';
import nl from './languages/nl.json';
import sv from './languages/sv.json';

interface Dict {
  [key: string]: string | Dict;
}

const LANGUAGES: Record<string, Dict> = { en, nb, no: nb, nn: nb, sv, da, de, fr, es, nl };

function lookup(dict: Dict, key: string): string | undefined {
  let node: string | Dict | undefined = dict;
  for (const part of key.split('.')) {
    if (typeof node !== 'object') return undefined;
    node = node[part];
  }
  return typeof node === 'string' ? node : undefined;
}

export function languageOf(hass?: HomeAssistant): string {
  return (hass?.locale?.language ?? hass?.language ?? 'en').toLowerCase();
}

/** Translates a dotted key, falling back to the base language and then English. */
export function localize(
  hass: HomeAssistant | undefined,
  key: string,
  params: Record<string, string | number> = {},
): string {
  const lang = languageOf(hass);
  const base = lang.replace(/-.*/, '');
  const dict = LANGUAGES[lang] ?? LANGUAGES[base] ?? en;
  const text = lookup(dict, key) ?? lookup(en, key) ?? key;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
