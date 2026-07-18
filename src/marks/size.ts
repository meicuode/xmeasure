/**
 * Mark Sizes — width/height rulers with a value label.
 * Placement (top/middle/bottom, left/middle/right) comes from settings and
 * can be overridden per call by the toolbar panel.
 */
import { requireSelection, requireArtboard } from '../core/env';
import {
  Rect,
  absoluteRect,
  bottom,
  centerX,
  centerY,
  right,
} from '../core/geometry';
import {
  HeightPlacement,
  WidthPlacement,
  getSettings,
} from '../core/settings';
import { THEME } from '../core/theme';
import { UnitContext, formatLength } from '../core/units';
import { drawBar } from './bar';
import {
  MarkKey,
  finalizeMark,
  isMarkLayer,
  markName,
  removeExistingMarks,
} from './container';
import { newMarkGroup } from './draw';
import { drawLabel, measureLabel } from './label';

export type SizeMode = 'width' | 'height' | 'both';

export interface SizeOptions {
  mode?: SizeMode;
  widthPlacement?: WidthPlacement;
  heightPlacement?: HeightPlacement;
}

/** rough label extent used for flip decisions before the text is measured */
const LABEL_ESTIMATE = 18;

export function markSizes(options: SizeOptions = {}): void {
  const env = requireSelection();
  if (!env) return;
  const s = getSettings();
  const mode: SizeMode = options.mode || 'both';
  const widthPlacement = options.widthPlacement || s.widthPlacement;
  const heightPlacement = options.heightPlacement || s.heightPlacement;
  const f = s.scale || 1;
  const ctx: UnitContext = { unit: s.unit, scale: s.scale, remBase: s.remBase };

  env.layers.forEach((layer: any) => {
    if (isMarkLayer(layer)) return;
    const artboard = requireArtboard(layer);
    if (!artboard) return;
    const rect = absoluteRect(layer, artboard);
    const artW = Number(artboard.frame.width);
    const artH = Number(artboard.frame.height);

    if (mode === 'width' || mode === 'both') {
      markWidth(layer, artboard, rect, widthPlacement, f, ctx, artH);
    }
    if (mode === 'height' || mode === 'both') {
      markHeight(layer, artboard, rect, heightPlacement, f, ctx, artW);
    }
  });
}

function markWidth(
  layer: any,
  artboard: any,
  rect: Rect,
  placement: WidthPlacement,
  f: number,
  ctx: UnitContext,
  artboardHeight: number
): void {
  const d = THEME.dim;
  const outside = (d.gap + LABEL_ESTIMATE) * f;
  // flip if the bar+label would leave the artboard
  let p = placement;
  if (p === 'top' && rect.y - outside < 0) p = 'bottom';
  if (p === 'bottom' && bottom(rect) + outside > artboardHeight) p = 'top';

  let barY: number;
  if (p === 'top') barY = rect.y - d.gap * f;
  else if (p === 'bottom') barY = bottom(rect) + d.gap * f;
  else barY = centerY(rect);

  const key: MarkKey = {
    kind: 'size',
    source: String(layer.id),
    variant: 'width',
  };
  removeExistingMarks(artboard, key);
  const group = newMarkGroup(artboard, markName('width', layer.name));
  drawBar(group, rect.x, barY, rect.width, 'h', f);
  const labelGap = d.gap * f;
  drawLabel(group, formatLength(rect.width, ctx), f, measureLabel(), (w, h) => ({
    x: centerX(rect),
    y:
      p === 'bottom'
        ? barY + labelGap + h / 2
        : p === 'top'
          ? barY - labelGap - h / 2
          : barY,
  }));
  finalizeMark(group, key);
}

function markHeight(
  layer: any,
  artboard: any,
  rect: Rect,
  placement: HeightPlacement,
  f: number,
  ctx: UnitContext,
  artboardWidth: number
): void {
  const d = THEME.dim;
  const outside = (d.gap + LABEL_ESTIMATE * 2) * f;
  let p = placement;
  if (p === 'left' && rect.x - outside < 0) p = 'right';
  if (p === 'right' && right(rect) + outside > artboardWidth) p = 'left';

  let barX: number;
  if (p === 'left') barX = rect.x - d.gap * f;
  else if (p === 'right') barX = right(rect) + d.gap * f;
  else barX = centerX(rect);

  const key: MarkKey = {
    kind: 'size',
    source: String(layer.id),
    variant: 'height',
  };
  removeExistingMarks(artboard, key);
  const group = newMarkGroup(artboard, markName('height', layer.name));
  drawBar(group, barX, rect.y, rect.height, 'v', f);
  const labelGap = THEME.dim.gap * f;
  drawLabel(group, formatLength(rect.height, ctx), f, measureLabel(), (w) => ({
    x:
      p === 'right'
        ? barX + labelGap + w / 2
        : p === 'left'
          ? barX - labelGap - w / 2
          : barX,
    y: centerY(rect),
  }));
  finalizeMark(group, key);
}
