/**
 * Mark Overlay — semi-transparent tinted rect over each selected layer.
 */
import { requireSelection, requireArtboard } from '../core/env';
import { absoluteRect } from '../core/geometry';
import { getSetting } from '../core/settings';
import { THEME } from '../core/theme';
import {
  MarkKey,
  finalizeMark,
  isMarkLayer,
  markName,
  removeExistingMarks,
} from './container';
import { drawRect, newMarkGroup } from './draw';

export function markOverlay(): void {
  const env = requireSelection();
  if (!env) return;
  const f = getSetting('scale') || 1;

  env.layers.forEach((layer: any) => {
    if (isMarkLayer(layer)) return;
    const artboard = requireArtboard(layer);
    if (!artboard) return;

    const rect = absoluteRect(layer, artboard);
    const key: MarkKey = { kind: 'overlay', source: String(layer.id) };
    removeExistingMarks(artboard, key);

    const group = newMarkGroup(artboard, markName('overlay', layer.name));
    drawRect(group, rect, {
      fill: THEME.color.measureFill,
      borderColor: THEME.color.measure,
      borderThickness: THEME.dim.bar * f,
    });
    finalizeMark(group, key);
  });
}
