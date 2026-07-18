/**
 * Pure: build the text lines shown in a Properties mark from extracted layer
 * data, honoring the enabled-properties setting, unit and color format.
 *
 * Lines are value-only (no "fill:"/"radius:" prefixes) — the bubble presents
 * bare values per the product spec; a short label is kept only where the
 * bare value would be ambiguous (opacity/radius/line/spacing).
 */
import { ColorFormat, formatColor } from '../core/colors';
import { nameForColor } from '../core/color-names';
import { PropertyKey } from '../core/settings';
import { UnitContext, formatLength, roundTo } from '../core/units';
import { XLayerData, uniformRadius } from '../spec/model';

export interface PropertyLineContext {
  properties: PropertyKey[];
  colorFormat: ColorFormat;
  unit: UnitContext;
  colorNames: Record<string, string>;
}

export function propertyLines(
  layer: XLayerData,
  ctx: PropertyLineContext
): string[] {
  const on = (k: PropertyKey) => ctx.properties.indexOf(k) !== -1;
  const len = (v: number) => formatLength(v, ctx.unit);
  const col = (hex: string) => {
    // concise: marks drop the " 100%" suffix that the spec format carries
    const formatted = formatColor(hex, ctx.colorFormat, true);
    const name = nameForColor(hex, ctx.colorNames);
    return name ? `${name} (${formatted})` : formatted;
  };
  const out: string[] = [];

  if (on('layer-name') && layer.name) out.push(layer.name);
  if (on('style-name') && layer.styleName) out.push(layer.styleName);

  if (on('fill')) {
    layer.fills.forEach((f) => {
      if (f.type === 'color' && f.color) {
        out.push(col(f.color));
      } else if (f.type === 'gradient' && f.gradient) {
        const stops = f.gradient.stops.map((s) => col(s.color)).join(' → ');
        out.push(`${f.gradient.type}-gradient ${stops}`);
      }
    });
  }

  if (on('opacity')) {
    out.push(`opacity: ${Math.round(layer.opacity * 100)}%`);
  }

  if (on('radius')) {
    const uni = uniformRadius(layer.radius);
    if (uni === null) {
      out.push(
        `radius: ${layer.radius.map((r) => roundTo(r / orOne(ctx.unit.scale), 2)).join('/')}`
      );
    } else if (uni > 0) {
      out.push(`radius: ${len(uni)}`);
    }
  }

  if (on('border')) {
    layer.borders.forEach((b) => {
      out.push(`border: ${b.position} ${len(b.thickness)} ${col(b.color)}`);
    });
  }

  if (on('shadow')) {
    layer.shadows.forEach((s) => {
      out.push(
        `shadow:${s.inner ? ' inner' : ''} ${len(s.x)} ${len(s.y)} ${len(
          s.blur
        )} ${len(s.spread)} ${col(s.color)}`
      );
    });
  }

  if (layer.type === 'text' && layer.text) {
    const t = layer.text;
    if (on('font-size')) out.push(`font-size: ${len(t.fontSize)}`);
    if (on('font-face')) out.push(`font: ${t.fontFamily}`);
    if (on('text-color') && t.color) out.push(`color: ${col(t.color)}`);
    if (on('line-height') && t.lineHeight !== null) {
      out.push(`line: ${len(t.lineHeight)}`);
    }
    if (on('character-spacing') && t.letterSpacing !== null) {
      out.push(`spacing: ${len(t.letterSpacing)}`);
    }
  }

  return out;
}

function orOne(v: number): number {
  return v > 0 ? v : 1;
}
