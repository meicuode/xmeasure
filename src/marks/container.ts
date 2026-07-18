/**
 * Mark registry: naming, source-binding and replace-on-remark.
 *
 * Like the original Sketch Measure, every mark is its own '#'-prefixed group
 * sitting directly at the artboard root. Identity is carried by persisted
 * layer settings (kind + source layer id + variant), so re-marking the same
 * target replaces the previous mark instead of stacking a duplicate.
 */
import {
  LAYER_KEYS,
  layerSetting,
  setLayerSetting,
} from '../core/settings';

export const MARK_PREFIX = '#';

export interface MarkKey {
  kind: 'overlay' | 'size' | 'spacing' | 'property' | 'note' | 'coordinate';
  source: string;
  /** identity variant, e.g. 'width' / 'height' / 'edge-left' / 'h' / 'v' */
  variant?: string;
}

export function isMarkName(name: any): boolean {
  return typeof name === 'string' && name.indexOf(MARK_PREFIX) === 0;
}

/** True when the layer is a mark or lives inside one (up to the artboard). */
export function isMarkLayer(layer: any): boolean {
  let cur = layer;
  while (cur && cur.type !== 'Artboard' && cur.type !== 'SymbolMaster' && cur.type !== 'Page') {
    if (isMarkName(cur.name)) return true;
    cur = cur.parent;
  }
  return false;
}

export function markName(kind: string, sourceName: string): string {
  const clean = String(sourceName || '')
    .replace(/[\r\n]/g, ' ')
    .trim()
    .slice(0, 40);
  return `${MARK_PREFIX}${kind}-${clean || 'layer'}`;
}

export function marksIn(artboard: any): any[] {
  const out: any[] = [];
  const layers = artboard && artboard.layers;
  if (!layers || typeof layers.forEach !== 'function') return out;
  layers.forEach((l: any) => {
    if (isMarkName(l.name)) out.push(l);
  });
  return out;
}

export function removeExistingMarks(artboard: any, key: MarkKey): void {
  const doomed = marksIn(artboard).filter((l) => {
    if (layerSetting(l, LAYER_KEYS.kind) !== key.kind) return false;
    if (layerSetting(l, LAYER_KEYS.source) !== key.source) return false;
    if (key.variant !== undefined) {
      return layerSetting(l, LAYER_KEYS.variant) === key.variant;
    }
    return true;
  });
  doomed.forEach((l) => l.remove());
}

/** Stamp identity settings and tighten the group frame. */
export function finalizeMark(group: any, key: MarkKey): void {
  setLayerSetting(group, LAYER_KEYS.kind, key.kind);
  setLayerSetting(group, LAYER_KEYS.source, key.source);
  if (key.variant !== undefined) {
    setLayerSetting(group, LAYER_KEYS.variant, key.variant);
  }
  try {
    group.adjustToFit();
  } catch (e) {
    // keep the loose frame if adjustToFit is unavailable
  }
}
