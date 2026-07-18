/**
 * Mark Spacings.
 * - 1 selected layer  → distance bars from the layer to all four artboard
 *   edges (which edges come from settings, panel can override).
 * - 2 selected layers → gap bars between facing edges when the rects are
 *   disjoint on an axis; edge-to-edge inset bars when they overlap
 *   (the "child inside container → padding" case).
 *
 * The value label is placed to one *side* of the bar (never on top of it);
 * the side is configurable (settings default + per-mark override) and can be
 * flipped after the fact from the toolbar's direction buttons, which call
 * repositionSpacingLabel() using geometry persisted on the mark group.
 */
import { message, requireSelection, requireArtboard, getDocument } from '../core/env';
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
import {
  Edge,
  LAYER_KEYS,
  SpacingLabelPlacement,
  getSettings,
  layerSetting,
  setLayerSetting,
} from '../core/settings';
import { t } from '../core/i18n';
import { UnitContext, formatLength } from '../core/units';
import { Orientation, drawBar } from './bar';
import {
  MarkKey,
  finalizeMark,
  isMarkLayer,
  isMarkName,
  markName,
  removeExistingMarks,
} from './container';
import { newMarkGroup } from './draw';
import { drawLabel, labelCenterBesideBar, measureLabel } from './label';

export interface SpacingOptions {
  edges?: Edge[];
  labelPlacement?: SpacingLabelPlacement;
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
  const placement = options.labelPlacement || s.spacingLabelPlacement;

  if (layers.length === 1) {
    const layer = layers[0];
    const artboard = requireArtboard(layer);
    if (!artboard) return;
    markEdges(layer, artboard, options.edges || s.spacingEdges, f, ctx, placement);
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
  markPair(a, b, artboard, f, ctx, placement);
}

/**
 * Draw one spacing bar with its value label offset to `placement` side, and
 * persist the geometry so the label can be repositioned later.
 */
function drawSpacingBar(
  group: any,
  x: number,
  y: number,
  length: number,
  o: Orientation,
  value: string,
  placement: SpacingLabelPlacement,
  f: number
): void {
  drawBar(group, x, y, length, o, f);
  const midX = o === 'h' ? x + length / 2 : x;
  const midY = o === 'h' ? y : y + length / 2;
  drawLabel(group, value, f, measureLabel(), (w, h) =>
    labelCenterBesideBar(midX, midY, placement, w, h, f)
  );
  // persist for repositionSpacingLabel()
  setLayerSetting(group, LAYER_KEYS.barInfo, { x, y, length, o });
  setLayerSetting(group, LAYER_KEYS.labelText, value);
  setLayerSetting(group, LAYER_KEYS.labelPlacement, placement);
}

/* ---------- 1 layer → all four artboard edges ---------- */

function markEdges(
  layer: any,
  artboard: any,
  edges: Edge[],
  f: number,
  ctx: UnitContext,
  placement: SpacingLabelPlacement
): void {
  const rect = absoluteRect(layer, artboard);
  const aw = Number(artboard.frame.width);
  const ah = Number(artboard.frame.height);

  edges.forEach((edge) => {
    let x = 0;
    let y = 0;
    let length = 0;
    let orientation: Orientation = 'h';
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
    drawSpacingBar(group, x, y, length, orientation, formatLength(length, ctx), placement, f);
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
  ctx: UnitContext,
  placement: SpacingLabelPlacement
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
      o: Orientation;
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
      drawSpacingBar(group, j.x, j.y, j.length, j.o, formatLength(j.length, ctx), placement, f);
      finalizeMark(group, key);
    });
    return;
  }

  const h = horizontalGap(ra, rb);
  if (h && h.gap > 0) {
    const key: MarkKey = { kind: 'spacing', source, variant: 'h' };
    removeExistingMarks(artboard, key);
    const group = newMarkGroup(artboard, markName('spacing-h', namePair));
    drawSpacingBar(group, h.from, h.at, h.gap, 'h', formatLength(h.gap, ctx), placement, f);
    finalizeMark(group, key);
  }
  const v = verticalGap(ra, rb);
  if (v && v.gap > 0) {
    const key: MarkKey = { kind: 'spacing', source, variant: 'v' };
    removeExistingMarks(artboard, key);
    const group = newMarkGroup(artboard, markName('spacing-v', namePair));
    drawSpacingBar(group, v.at, v.from, v.gap, 'v', formatLength(v.gap, ctx), placement, f);
    finalizeMark(group, key);
  }
}

/** order two intersecting rects as [outer, inner] by area */
function containerFirst(a: Rect, b: Rect): [Rect, Rect] {
  return a.width * a.height >= b.width * b.height ? [a, b] : [b, a];
}

/* ---------- reposition label from the toolbar direction buttons ---------- */

/**
 * Move the value label of every currently-selected spacing mark to
 * `placement` (top/bottom/left/right of its bar). The whole mark is redrawn
 * from the geometry persisted at mark time (artboard coordinates), which
 * sidesteps group-origin drift after adjustToFit. This is the plugin-side
 * stand-in for on-canvas hover: Sketch plugins can't observe canvas hover,
 * so the user selects the mark and clicks a direction button in the toolbar.
 */
export function repositionSpacingLabel(placement: SpacingLabelPlacement): void {
  const document = getDocument();
  if (!document) return;
  const selection = document.selectedLayers;
  if (!selection || selection.isEmpty) {
    message(t('select-spacing-mark'));
    return;
  }
  const s = getSettings();
  const f = s.scale || 1;
  const seen: Record<string, boolean> = {};
  let moved = 0;

  selection.layers.forEach((sel: any) => {
    const group = resolveSpacingGroup(sel);
    if (!group) return;
    const id = String(group.id);
    if (seen[id]) return;
    seen[id] = true;

    const artboard =
      typeof group.getParentArtboard === 'function'
        ? group.getParentArtboard()
        : null;
    if (!artboard) return;

    const info = layerSetting(group, LAYER_KEYS.barInfo);
    const value = layerSetting(group, LAYER_KEYS.labelText);
    const source = layerSetting(group, LAYER_KEYS.source);
    const variant = layerSetting(group, LAYER_KEYS.variant);
    if (!info || typeof info.length !== 'number' || !value || !source) return;

    const key: MarkKey = {
      kind: 'spacing',
      source: String(source),
      variant: variant === undefined || variant === null ? undefined : String(variant),
    };
    const name = String(group.name);
    group.remove();

    const redrawn = newMarkGroup(artboard, name);
    drawSpacingBar(
      redrawn,
      Number(info.x),
      Number(info.y),
      Number(info.length),
      info.o === 'v' ? 'v' : 'h',
      String(value),
      placement,
      f
    );
    finalizeMark(redrawn, key);
    moved++;
  });

  message(moved ? t('label-moved') : t('select-spacing-mark'));
}

/** Walk up from a selected layer to the enclosing spacing mark group. */
function resolveSpacingGroup(layer: any): any | null {
  let cur = layer;
  while (cur && cur.type !== 'Artboard' && cur.type !== 'SymbolMaster' && cur.type !== 'Page') {
    if (
      isMarkName(cur.name) &&
      layerSetting(cur, LAYER_KEYS.kind) === 'spacing'
    ) {
      return cur;
    }
    cur = cur.parent;
  }
  return null;
}
