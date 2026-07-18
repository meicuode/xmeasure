/**
 * Pure color parsing/formatting — no Sketch APIs.
 *
 * The Sketch JS API reports colors as '#rrggbb' or '#rrggbbaa' hex strings.
 * The spec data format (inherited from the classic Sketch Measure) represents
 * every color as an object carrying all four display formats, keyed by the
 * same format ids the original used.
 */

export type ColorFormat = 'color-hex' | 'argb-hex' | 'css-rgba' | 'ui-color';

export const COLOR_FORMATS: ColorFormat[] = [
  'color-hex',
  'argb-hex',
  'css-rgba',
  'ui-color',
];

export interface RGBA {
  r: number; // 0-255 int
  g: number;
  b: number;
  a: number; // 0-1
}

export interface SMColor extends RGBA {
  'color-hex': string;
  'argb-hex': string;
  'css-rgba': string;
  'ui-color': string;
}

export function parseHex(hex: string): RGBA | null {
  if (typeof hex !== 'string') return null;
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) {
    h = h.split('').map((c) => c + c).join('');
  }
  if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(h)) return null;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a: round2(a) };
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function hex2(v: number): string {
  return v.toString(16).toUpperCase().padStart(2, '0');
}

/** upstream format: '#RRGGBB NN%' — the percentage is always present */
export function toColorHex(c: RGBA): string {
  const base = `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
  return `${base} ${Math.round(c.a * 100)}%`;
}

export function toArgbHex(c: RGBA): string {
  return `#${hex2(Math.round(c.a * 255))}${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
}

export function toCssRgba(c: RGBA): string {
  return `rgba(${c.r},${c.g},${c.b},${round2(c.a)})`;
}

export function toUiColor(c: RGBA): string {
  const f = (v: number) => (v / 255).toFixed(2);
  return `(r:${f(c.r)} g:${f(c.g)} b:${f(c.b)} a:${c.a.toFixed(2)})`;
}

export function smColor(hex: string): SMColor | null {
  const c = parseHex(hex);
  if (!c) return null;
  return {
    ...c,
    'color-hex': toColorHex(c),
    'argb-hex': toArgbHex(c),
    'css-rgba': toCssRgba(c),
    'ui-color': toUiColor(c),
  };
}

/**
 * Format a Sketch hex color in the user's configured color format.
 *
 * `concise` trims the trailing " 100%" from color-hex for on-canvas marks,
 * where the always-present percentage (needed verbatim in the spec export)
 * is visual noise. Spec encoding calls smColor() directly and is unaffected.
 */
export function formatColor(
  hex: string,
  format: ColorFormat,
  concise: boolean = false
): string {
  const c = smColor(hex);
  if (!c) return hex;
  const value = c[format] || c['color-hex'];
  if (concise) return value.replace(/ 100%$/, '');
  return value;
}

/** '#RRGGBB' — normalized 6-digit uppercase key for color-name matching. */
export function rgbKey(hex: string): string | null {
  const c = parseHex(hex);
  if (!c) return null;
  return `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`;
}
