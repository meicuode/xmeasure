/**
 * Mark Spacings.
 * - 1 selected layer  → distance bars from the layer to the artboard edges
 *   (which edges come from settings, panel can override).
 * - 2 selected layers → gap bars between facing edges when the rects are
 *   disjoint on an axis; edge-to-edge inset bars when they overlap
 *   (the "child inside container → padding" case).
 */
import { message, requireSelection, requireArtboard } from '../core/env';
import {
  Rect,
  absoluteRect,
  bottom,
  centerX,
  centerY,
  edgeInsets,
  horizontalGap,
  intersects,
  right,
  verticalGap,
} from '../core/geometry';
import { Edge, getSettings } from '../core/settings';
import { t } from '../core/i18n';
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

export interface SpacingOptions {
  edges?: Edge[];
}

export function markSpacings(options: SpacingOptions = {}): void {
  const env = requireSelection();
  if (!env) return;
  const layers = env.layers.filter((l: any) => !isMarkLayer(l));
  if (layers.length !== 1 && layers.length !== 2) {
    message(t('select-one-or-two'));
    return;
  }
  const s = getSettings();
  const f = s.scale || 1;
  const ctx: UnitContext = { unit: s.unit, scale: s.scale, remBase: s.remBase };

  if (layers.length === 1) {
    const layer = layers[0];
    const artboard = requireArtboard(layer);
    if (!artboard) return;
    markEdges(layer, artboard, options.edges || s.spacingEdges, f, ctx);
    return;
  }

  const [a, b] = layers;
  const artboard = requireArtboard(a);
  if (!artboard) return;
  const artboardB = b.getParentArtboard && b.getParentArtboard();
  if (!artboardB || String(artboardB.id) !== String(artboard.id)) {
    message(t('select-one-or-two'));
    return;
  }
  markPair(a, b, artboard, f, ctx);
}

/* ---------- 1 layer → artboard edges ---------- */

function markEdges(
  layer: any,
  artboard: any,
  edges: Edge[],
  f: number,
  ctx: UnitContext
): void {
  const rect = absoluteRect(layer, artboard);
  const aw = Number(artboard.frame.width);
  const ah = Number(artboard.frame.height);

  edges.forEach((edge) => {
    let x = 0;
    let y = 0;
    let length = 0;
    let orientation: 'h' | 'v' = 'h';
    if (edge === 'left') {
      length = rect.x;
      x = 0;
      y = centerY(rect);
      orientation = 'h';
    } else if (edge === 'right') {
      length = aw - right(rect);
      x = right(rect);
      y = centerY(rect);
      orientation = 'h';
    } else if (edge === 'top') {
      length = rect.y;
      x = centerX(rect);
      y = 0;
      orientation = 'v';
    } else {
      length = ah - bottom(rect);
      x = centerX(rect);
      y = bottom(rect);
      orientation = 'v';
    }
    if (length <= 0) return;

    const key: MarkKey = {
      kind: 'spacing',
      source: String(layer.id),
      variant: `edge-${edge}`,
    };
    removeExistingMarks(artboard, key);
    const group = newMarkGroup(artboard, markName(`spacing-${edge}`, layer.name));
    drawBar(group, x, y, length, orientation, f);
    const mid =
      orientation === 'h' ? { x: x + length / 2, y } : { x, y: y + length / 2 };
    drawLabel(group, formatLength(length, ctx), f, measureLabel(), () => mid);
    finalizeMark(group, key);
  });
}

/* ---------- 2 layers ---------- */

function pairSource(a: any, b: any): string {
  const ids = [String(a.id), String(b.id)].sort();
  return ids.join(':');
}

function markPair(
  a: any,
  b: any,
  artboard: any,
  f: number,
  ctx: UnitContext
): void {
  const ra = absoluteRect(a, artboard);
  const rb = absoluteRect(b, artboard);
  const source = pairSource(a, b);
  const namePair = `${a.name}-${b.name}`;

  if (intersects(ra, rb)) {
    const [outer, inner] = containerFirst(ra, rb);
    const insets = edgeInsets(outer, inner);
    const jobs: {
      edge: keyof typeof insets;
      length: number;
      x: number;
      y: number;
      o: 'h' | 'v';
    }[] = [
      { edge: 'left', length: insets.left, x: outer.x, y: centerY(inner), o: 'h' },
      { edge: 'right', length: insets.right, x: right(inner), y: centerY(inner), o: 'h' },
      { edge: 'top', length: insets.top, x: centerX(inner), y: outer.y, o: 'v' },
      { edge: 'bottom', length: insets.bottom, x: centerX(inner), y: bottom(inner), o: 'v' },
    ];
    jobs.forEach((j) => {
      if (j.length <= 0) return;
      const key: MarkKey = {
        kind: 'spacing',
        source,
        variant: `inset-${j.edge}`,
      };
      removeExistingMarks(artboard, key);
      const group = newMarkGroup(artboard, markName(`spacing-${j.edge}`, namePair));
      drawBar(group, j.x, j.y, j.length, j.o, f);
      const mid =
        j.o === 'h'
          ? { x: j.x + j.length / 2, y: j.y }
          : { x: j.x, y: j.y + j.length / 2 };
      drawLabel(group, formatLength(j.length, ctx), f, measureLabel(), () => mid);
      finalizeMark(group, key);
    });
    return;
  }

  const h = horizontalGap(ra, rb);
  if (h && h.gap > 0) {
    const key: MarkKey = { kind: 'spacing', source, variant: 'h' };
    removeExistingMarks(artboard, key);
    const group = newMarkGroup(artboard, markName('spacing-h', namePair));
    drawBar(group, h.from, h.at, h.gap, 'h', f);
    drawLabel(group, formatLength(h.gap, ctx), f, measureLabel(), () => ({
      x: h.from + h.gap / 2,
      y: h.at,
    }));
    finalizeMark(group, key);
  }
  const v = verticalGap(ra, rb);
  if (v && v.gap > 0) {
    const key: MarkKey = { kind: 'spacing', source, variant: 'v' };
    removeExistingMarks(artboard, key);
    const group = newMarkGroup(artboard, markName('spacing-v', namePair));
    drawBar(group, v.at, v.from, v.gap, 'v', f);
    drawLabel(group, formatLength(v.gap, ctx), f, measureLabel(), () => ({
      x: v.at,
      y: v.from + v.gap / 2,
    }));
    finalizeMark(group, key);
  }
}

/** order two intersecting rects as [outer, inner] by area */
function containerFirst(a: Rect, b: Rect): [Rect, Rect] {
  return a.width * a.height >= b.width * b.height ? [a, b] : [b, a];
}
