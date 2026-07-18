/**
 * Pure CSS string generation matching the classic Sketch Measure spec output:
 * an array of "property: value;" strings shown (and copyable) in the viewer.
 */
import { parseHex, toCssRgba } from '../core/colors';
import { roundTo } from '../core/units';
import { XFill, XGradient, XLayerData, uniformRadius } from './model';

function cssColor(hex: string): string {
  const c = parseHex(hex);
  if (!c) return hex;
  if (c.a >= 1) {
    return `#${[c.r, c.g, c.b]
      .map((v) => v.toString(16).toUpperCase().padStart(2, '0'))
      .join('')}`;
  }
  return toCssRgba(c);
}

function px(v: number): string {
  return `${roundTo(v, 2)}px`;
}

function gradientCss(g: XGradient): string {
  const stops = g.stops
    .map((s) => `${cssColor(s.color)} ${roundTo(s.position * 100, 2)}%`)
    .join(', ');
  if (g.type === 'radial') {
    return `background-image: radial-gradient(circle, ${stops});`;
  }
  if (g.type === 'angular') {
    return `background-image: conic-gradient(${stops});`;
  }
  // css angle: 0deg = to top, 90deg = to right
  const dx = g.to.x - g.from.x;
  const dy = g.to.y - g.from.y;
  const angle = roundTo((Math.atan2(dx, -dy) * 180) / Math.PI, 2);
  return `background-image: linear-gradient(${angle}deg, ${stops});`;
}

function backgroundCss(fills: XFill[]): string[] {
  const out: string[] = [];
  fills.forEach((f) => {
    if (f.type === 'color' && f.color) {
      out.push(`background: ${cssColor(f.color)};`);
    } else if (f.type === 'gradient' && f.gradient) {
      out.push(gradientCss(f.gradient));
    }
  });
  return out;
}

export function cssFor(layer: XLayerData): string[] {
  const out: string[] = [];
  out.push(`width: ${px(layer.rect.width)};`);
  out.push(`height: ${px(layer.rect.height)};`);

  if (layer.type === 'text' && layer.text) {
    const t = layer.text;
    if (t.color) out.push(`color: ${cssColor(t.color)};`);
    out.push(`font-family: "${t.fontFamily}";`);
    out.push(`font-size: ${px(t.fontSize)};`);
    if (t.lineHeight !== null) out.push(`line-height: ${px(t.lineHeight)};`);
    if (t.letterSpacing !== null) {
      out.push(`letter-spacing: ${px(t.letterSpacing)};`);
    }
    if (t.alignment && t.alignment !== 'left') {
      out.push(`text-align: ${t.alignment === 'justified' ? 'justify' : t.alignment};`);
    }
  } else {
    out.push(...backgroundCss(layer.fills));
  }

  layer.borders.forEach((b) => {
    out.push(`border: ${px(b.thickness)} solid ${cssColor(b.color)};`);
  });

  const uni = uniformRadius(layer.radius);
  if (uni === null) {
    out.push(`border-radius: ${layer.radius.map((r) => px(r)).join(' ')};`);
  } else if (uni > 0) {
    out.push(`border-radius: ${px(uni)};`);
  }

  if (layer.shadows.length) {
    const shadows = layer.shadows
      .map(
        (s) =>
          `${s.inner ? 'inset ' : ''}${px(s.x)} ${px(s.y)} ${px(s.blur)} ${px(
            s.spread
          )} ${cssColor(s.color)}`
      )
      .join(', ');
    out.push(`box-shadow: ${shadows};`);
  }

  if (layer.opacity < 1) {
    out.push(`opacity: ${roundTo(layer.opacity, 2)};`);
  }
  return out;
}
