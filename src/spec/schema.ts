/**
 * Spec data schema — the JSON contract consumed by the vendored viewer
 * (the classic Sketch Measure `template.html` / `SMApp`), plus pure encoders
 * from the intermediate XLayerData model.
 *
 * Field names and enum *string* values below are taken verbatim from the
 * upstream data producer (Sketch Measure common.js: colorToJSON, rectToJSON,
 * getFills/getBorders/getShadows, the FillTypes/BorderPositions/GradientTypes
 * tables) so our output drops straight into template.html unchanged.
 */
import { SMColor, smColor } from '../core/colors';
import { roundTo } from '../core/units';
import { cssFor } from './css';
import { XLayerData } from './model';

export interface SMRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SMGradientStop {
  color: SMColor;
  position: number;
}

export interface SMGradient {
  type: string; // 'linear' | 'radial' | 'angular'
  from: { x: number; y: number };
  to: { x: number; y: number };
  colorStops: SMGradientStop[];
}

export interface SMFill {
  fillType: string; // 'color' | 'gradient'
  color?: SMColor;
  gradient?: SMGradient;
}

export interface SMBorder {
  fillType: string; // 'color' | 'gradient'
  position: string; // 'center' | 'inside' | 'outside'
  thickness: number;
  color?: SMColor;
  gradient?: SMGradient;
}

export interface SMShadow {
  type: 'outer' | 'inner';
  offsetX: number;
  offsetY: number;
  blurRadius: number;
  spread: number;
  color: SMColor;
}

export interface SMExportable {
  name: string;
  format: string;
  path: string;
}

export interface SMLayerJSON {
  objectID: string;
  type: string; // 'shape' | 'text' | 'symbol' | 'slice'
  name: string;
  rect: SMRect;
  rotation?: number;
  radius?: number | number[];
  fills?: SMFill[];
  borders?: SMBorder[];
  shadows?: SMShadow[];
  opacity?: number;
  styleName?: string;
  css?: string[];
  exportable?: SMExportable[];
  content?: string;
  color?: SMColor;
  fontSize?: number;
  fontFace?: string;
  textAlign?: string;
  letterSpacing?: number;
  lineHeight?: number;
}

export interface SMNote {
  rect: SMRect;
  note: string;
}

export interface SMArtboardJSON {
  pageName: string;
  pageObjectID: string;
  name: string;
  slug: string;
  objectID: string;
  width: number;
  height: number;
  imagePath: string;
  layers: SMLayerJSON[];
  notes: SMNote[];
}

export interface SMSliceJSON {
  name: string;
  objectID: string;
  rect: SMRect;
  exportable: SMExportable[];
}

export interface SMData {
  scale: string;
  unit: string;
  colorFormat: string;
  artboards: SMArtboardJSON[];
  slices: SMSliceJSON[];
  colors: { name: string; color: SMColor }[];
}

/* ---- enum string maps (verbatim from upstream common.js) ---- */

const FILL_TYPE: Record<string, string> = {
  color: 'color',
  gradient: 'gradient',
  pattern: 'pattern',
};

const GRADIENT_TYPE: Record<string, string> = {
  linear: 'linear',
  radial: 'radial',
  angular: 'angular',
};

const BORDER_POSITION: Record<string, string> = {
  center: 'center',
  inside: 'inside',
  outside: 'outside',
};

const BLACK: SMColor = smColor('#000000') as SMColor;

function color(hex: string | undefined | null): SMColor {
  return (hex && smColor(hex)) || BLACK;
}

export function encodeRect(r: {
  x: number;
  y: number;
  width: number;
  height: number;
}): SMRect {
  return {
    x: roundTo(r.x, 1),
    y: roundTo(r.y, 1),
    width: roundTo(r.width, 1),
    height: roundTo(r.height, 1),
  };
}

function encodeGradient(g: NonNullable<XLayerData['fills'][number]['gradient']>): SMGradient {
  return {
    type: GRADIENT_TYPE[g.type] || 'linear',
    from: g.from,
    to: g.to,
    colorStops: g.stops.map((s) => ({
      color: color(s.color),
      position: roundTo(s.position, 4),
    })),
  };
}

export function encodeLayer(x: XLayerData): SMLayerJSON {
  const out: SMLayerJSON = {
    objectID: x.id,
    type: sliceOrType(x),
    name: htmlEncode(x.name),
    rect: encodeRect(x.rect),
  };

  // slices carry only geometry + exportable (matches upstream getLayer)
  if (out.type === 'slice') {
    out.exportable = [];
    return out;
  }

  out.rotation = roundTo(x.rotation, 2);
  out.radius = encodeRadius(x.radius);
  out.fills = x.fills.map((f) => {
    const fill: SMFill = { fillType: FILL_TYPE[f.type] || 'color' };
    if (f.type === 'color') fill.color = color(f.color);
    if (f.type === 'gradient' && f.gradient) fill.gradient = encodeGradient(f.gradient);
    return fill;
  });
  out.borders = x.borders.map((b) => ({
    fillType: 'color',
    position: BORDER_POSITION[b.position] || 'inside',
    thickness: roundTo(b.thickness, 2),
    color: color(b.color),
  }));
  out.shadows = x.shadows.map((s) => ({
    type: s.inner ? 'inner' : 'outer',
    offsetX: roundTo(s.x, 2),
    offsetY: roundTo(s.y, 2),
    blurRadius: roundTo(s.blur, 2),
    spread: roundTo(s.spread, 2),
    color: color(s.color),
  }));
  out.opacity = roundTo(x.opacity, 2);
  out.styleName = x.styleName || '';
  out.css = cssFor(x);
  out.exportable = [];

  if (x.type === 'text' && x.text) {
    out.content = htmlEncode(x.text.content);
    out.color = color(x.text.color);
    out.fontSize = roundTo(x.text.fontSize, 2);
    out.fontFace = x.text.fontFamily;
    out.textAlign = x.text.alignment;
    out.letterSpacing = x.text.letterSpacing === null ? 0 : roundTo(x.text.letterSpacing, 2);
    if (x.text.lineHeight !== null) out.lineHeight = roundTo(x.text.lineHeight, 2);
  }
  return out;
}

/** upstream layerType: text | symbol | slice | shape */
function sliceOrType(x: XLayerData): string {
  if (x.type === 'slice') return 'slice';
  if (x.type === 'symbol') return 'symbol';
  if (x.type === 'text') return 'text';
  if (x.exportFormats.length) return 'slice';
  return 'shape';
}

/** upstream getRadius: single number when uniform, else the array */
function encodeRadius(radius: number[]): number | number[] {
  if (!radius.length) return 0;
  const first = radius[0];
  return radius.every((r) => r === first) ? first : radius.map((r) => roundTo(r, 2));
}

/** url/file-safe slug matching upstream toSlug(page + ' ' + artboard) */
export function slugify(name: string, id: string): string {
  const clean = String(name)
    .toLowerCase()
    .replace(/(<([^>]+)>)/gi, '')
    .replace(/[/+|]/g, ' ')
    .replace(/[!@#$%^&*()?={}[\]\\,.:;']/gi, '')
    .replace(/\s+/g, '-');
  return clean || String(id).replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase() || 'artboard';
}

/** HTML-encode layer/artboard/page names as the upstream data producer did. */
export function htmlEncode(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

