/**
 * Color name lookup: document Color Variables (swatches) merged with the
 * user-managed name→hex list stored in the document settings.
 */
import { rgbKey } from './colors';
import { documentSetting, setDocumentSetting } from './settings';

export interface ColorName {
  name: string;
  color: string; // '#RRGGBB' or '#RRGGBBAA'
}

const DOC_KEY = 'colorNames';

export function storedColorNames(document: any): ColorName[] {
  const raw = documentSetting(document, DOC_KEY);
  return Array.isArray(raw) ? raw : [];
}

export function saveColorNames(document: any, names: ColorName[]): void {
  setDocumentSetting(document, DOC_KEY, names);
}

/** Swatches (Color Variables) first, user overrides last (override wins). */
export function getColorNames(document: any): ColorName[] {
  const out: ColorName[] = [];
  try {
    const swatches = document && document.swatches;
    if (swatches && typeof swatches.forEach === 'function') {
      swatches.forEach((s: any) => {
        if (s && s.name && s.color) {
          out.push({ name: String(s.name), color: String(s.color) });
        }
      });
    }
  } catch (e) {
    // swatches unavailable on this document/version — overrides still apply
  }
  return out.concat(storedColorNames(document));
}

/** Build a '#RRGGBB' → name map (later entries win). */
export function colorNameMap(names: ColorName[]): Record<string, string> {
  const map: Record<string, string> = {};
  names.forEach((n) => {
    const key = rgbKey(n.color);
    if (key) map[key] = n.name;
  });
  return map;
}

export function nameForColor(
  hex: string,
  map: Record<string, string>
): string | null {
  const key = rgbKey(hex);
  return (key && map[key]) || null;
}
