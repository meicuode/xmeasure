/**
 * Sketch API → XLayerData extraction. This is the single place that reads
 * layer styles from the live API; everything downstream is pure data.
 * Defensive throughout: any API drift degrades a field, never crashes a mark.
 */
import { absoluteRect } from '../core/geometry';
import {
  XBorder,
  XFill,
  XGradient,
  XLayerData,
  XLayerType,
  XShadow,
  XTextInfo,
} from './model';

function num(v: any, fallback: number = 0): number {
  const n = Number(v);
  return isNaN(n) ? fallback : n;
}

function str(v: any, fallback: string = ''): string {
  return v === undefined || v === null ? fallback : String(v);
}

export function classify(apiType: string): XLayerType {
  switch (apiType) {
    case 'ShapePath':
    case 'Shape':
      return 'shape';
    case 'Text':
      return 'text';
    case 'Group':
      return 'group';
    case 'SymbolInstance':
      return 'symbol';
    case 'Slice':
      return 'slice';
    case 'Image':
      return 'image';
    default:
      return 'other';
  }
}

function lower(v: any): string {
  return str(v).toLowerCase();
}

function extractFills(style: any): XFill[] {
  const out: XFill[] = [];
  const fills = (style && style.fills) || [];
  fills.forEach((fill: any) => {
    try {
      if (fill.enabled === false) return;
      const type = lower(fill.fillType || fill.fill);
      if (type === 'color') {
        out.push({ type: 'color', color: str(fill.color) });
      } else if (type === 'gradient' && fill.gradient) {
        const g = fill.gradient;
        const gtype = lower(g.gradientType);
        const gradient: XGradient = {
          type:
            gtype === 'radial'
              ? 'radial'
              : gtype === 'angular'
                ? 'angular'
                : 'linear',
          from: { x: num(g.from && g.from.x), y: num(g.from && g.from.y) },
          to: { x: num(g.to && g.to.x), y: num(g.to && g.to.y) },
          stops: (g.stops || []).map((s: any) => ({
            color: str(s.color),
            position: num(s.position),
          })),
        };
        out.push({ type: 'gradient', gradient });
      } else if (type === 'pattern') {
        out.push({ type: 'pattern' });
      }
    } catch (e) {
      // skip unreadable fill
    }
  });
  return out;
}

function extractBorders(style: any): XBorder[] {
  const out: XBorder[] = [];
  const borders = (style && style.borders) || [];
  borders.forEach((border: any) => {
    try {
      if (border.enabled === false) return;
      const pos = lower(border.position);
      out.push({
        position: pos === 'outside' ? 'outside' : pos === 'center' ? 'center' : 'inside',
        thickness: num(border.thickness, 1),
        color: str(border.color),
      });
    } catch (e) {
      // skip unreadable border
    }
  });
  return out;
}

function extractShadows(style: any): XShadow[] {
  const out: XShadow[] = [];
  const push = (list: any, inner: boolean) => {
    (list || []).forEach((s: any) => {
      try {
        if (s.enabled === false) return;
        out.push({
          inner,
          x: num(s.x),
          y: num(s.y),
          blur: num(s.blur),
          spread: num(s.spread),
          color: str(s.color),
        });
      } catch (e) {
        // skip unreadable shadow
      }
    });
  };
  push(style && style.shadows, false);
  push(style && style.innerShadows, true);
  return out;
}

function extractRadius(layer: any): number[] {
  try {
    if (layer.type === 'ShapePath' && layer.points) {
      return layer.points.map((p: any) => num(p.cornerRadius));
    }
    if (layer.type === 'Shape' && layer.layers && layer.layers[0]) {
      const first = layer.layers[0];
      if (first.points) {
        return first.points.map((p: any) => num(p.cornerRadius));
      }
    }
  } catch (e) {
    // fall through
  }
  return [];
}

function extractText(layer: any, style: any): XTextInfo | undefined {
  if (layer.type !== 'Text') return undefined;
  let color: string | null = null;
  try {
    color = style && style.textColor ? str(style.textColor) : null;
    if (!color) {
      const fills = extractFills(style);
      const solid = fills.find((f) => f.type === 'color');
      color = solid && solid.color ? solid.color : null;
    }
  } catch (e) {
    color = null;
  }
  const fontSize = num(style && style.fontSize, 12);

  // upstream: layer.lineHeight() || layer.font().defaultLineHeightForFont()
  let lineHeight: number | null = null;
  const lh = style ? style.lineHeight : null;
  if (lh !== null && lh !== undefined) {
    lineHeight = num(lh);
  } else {
    try {
      lineHeight = num(
        layer.sketchObject.font().defaultLineHeightForFont(),
        Math.round(fontSize * 1.2)
      );
    } catch (e) {
      lineHeight = Math.round(fontSize * 1.2);
    }
  }

  // upstream used the PostScript name (fontPostscriptName)
  let fontFamily = str(style && style.fontFamily, 'Helvetica Neue');
  try {
    const ps = layer.sketchObject.fontPostscriptName();
    if (ps) fontFamily = str(ps);
  } catch (e) {
    // family name is an acceptable fallback
  }

  // upstream TextAligns: left|right|center|justify (natural → left)
  let alignment = lower(style && style.alignment) || 'left';
  if (alignment === 'justified') alignment = 'justify';
  if (alignment === 'natural') alignment = 'left';

  const ls = style ? style.kerning : null;
  return {
    content: str(layer.text),
    color,
    fontSize,
    fontFamily,
    alignment,
    letterSpacing: ls === null || ls === undefined ? null : num(ls),
    lineHeight,
  };
}

function extractStyleName(layer: any): string | null {
  try {
    const shared = layer.sharedStyle;
    if (shared && shared.name) return str(shared.name);
  } catch (e) {
    // sharedStyle getter drift — treat as unstyled
  }
  return null;
}

function extractExportFormats(layer: any): XLayerData['exportFormats'] {
  const out: XLayerData['exportFormats'] = [];
  try {
    (layer.exportFormats || []).forEach((ef: any) => {
      out.push({
        size: str(ef.size, '1x'),
        suffix: str(ef.suffix),
        prefix: str(ef.prefix),
        format: str(ef.fileFormat, 'png'),
      });
    });
  } catch (e) {
    // no export formats readable
  }
  return out;
}

/**
 * Extract everything we need from a live layer.
 * `rectBasis` defaults to the layer's parent artboard coordinates; pass an
 * explicit override rect when rebasing detached symbol children.
 */
export function extractLayer(
  layer: any,
  artboard: any,
  rectOverride?: { x: number; y: number; width: number; height: number }
): XLayerData {
  const style = layer.style || null;
  let rotation = 0;
  try {
    rotation = num(layer.transform && layer.transform.rotation);
  } catch (e) {
    rotation = 0;
  }
  const out: XLayerData = {
    id: str(layer.id),
    name: str(layer.name),
    type: classify(str(layer.type)),
    rect: rectOverride || absoluteRect(layer, artboard),
    rotation,
    opacity: style && style.opacity !== undefined ? num(style.opacity, 1) : 1,
    radius: extractRadius(layer),
    fills: layer.type === 'Text' ? [] : extractFills(style),
    borders: extractBorders(style),
    shadows: extractShadows(style),
    styleName: extractStyleName(layer),
    text: extractText(layer, style),
    exportFormats: extractExportFormats(layer),
  };
  if (out.type === 'symbol') {
    try {
      const master = layer.master;
      if (master) {
        out.masterId = str(master.id);
        const mf = extractExportFormats(master);
        if (mf.length) out.masterExportFormats = mf;
      }
    } catch (e) {
      // master unavailable (foreign/detached) — instance entry is enough
    }
  }
  return out;
}
