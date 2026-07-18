/**
 * Intermediate layer model — plain typed data extracted from Sketch layers.
 * Pure (no Sketch imports): shared by the property mark renderer, the CSS
 * generator and the spec schema encoder, and unit-testable anywhere.
 * Colors are '#rrggbb'/'#rrggbbaa' hex strings at this stage.
 */
import { Rect } from '../core/geometry';

export interface XPoint {
  x: number;
  y: number;
}

export interface XGradientStop {
  color: string;
  position: number; // 0-1
}

export interface XGradient {
  type: 'linear' | 'radial' | 'angular';
  from: XPoint;
  to: XPoint;
  stops: XGradientStop[];
}

export interface XFill {
  type: 'color' | 'gradient' | 'pattern';
  color?: string;
  gradient?: XGradient;
}

export interface XBorder {
  position: 'inside' | 'center' | 'outside';
  thickness: number;
  color: string;
}

export interface XShadow {
  inner: boolean;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
}

export interface XTextInfo {
  content: string;
  color: string | null;
  fontSize: number;
  fontFamily: string;
  alignment: string; // 'left' | 'right' | 'center' | 'justified'
  /** null = auto */
  letterSpacing: number | null;
  /** null = auto */
  lineHeight: number | null;
}

export interface XExportFormat {
  size: string; // '1x', '2x', ...
  suffix: string;
  prefix: string;
  format: string; // 'png', 'svg', ...
}

/** Sketch JS API layer.type values we classify. */
export type XLayerType =
  | 'shape'
  | 'text'
  | 'group'
  | 'symbol'
  | 'slice'
  | 'image'
  | 'other';

export interface XLayerData {
  id: string;
  name: string;
  type: XLayerType;
  rect: Rect;
  rotation: number;
  opacity: number;
  radius: number[];
  fills: XFill[];
  borders: XBorder[];
  shadows: XShadow[];
  styleName: string | null;
  text?: XTextInfo;
  exportFormats: XExportFormat[];
  /** SymbolInstance only: master id + whether the master itself is exportable */
  masterId?: string;
  masterExportFormats?: XExportFormat[];
}

export function uniformRadius(radius: number[]): number | null {
  if (!radius.length) return 0;
  const first = radius[0];
  return radius.every((r) => r === first) ? first : null;
}
