/**
 * Mark Coordinates — crosshair at the layer origin plus an "x, y" label.
 */
import { requireSelection, requireArtboard } from '../core/env';
import { absoluteRect } from '../core/geometry';
import { getSettings } from '../core/settings';
import { THEME } from '../core/theme';
import { UnitContext, formatCoordinate } from '../core/units';
import {
  MarkKey,
  finalizeMark,
  isMarkLayer,
  markName,
  removeExistingMarks,
} from './container';
import { drawRect, newMarkGroup } from './draw';
import { drawLabel, measureLabel } from './label';

export function markCoordinates(): void {
  const env = requireSelection();
  if (!env) return;
  const s = getSettings();
  const f = s.scale || 1;
  const ctx: UnitContext = { unit: s.unit, scale: s.scale, remBase: s.remBase };

  env.layers.forEach((layer: any) => {
    if (isMarkLayer(layer)) return;
    const artboard = requireArtboard(layer);
    if (!artboard) return;
    const rect = absoluteRect(layer, artboard);
    const x = rect.x;
    const y = rect.y;

    const key: MarkKey = { kind: 'coordinate', source: String(layer.id) };
    removeExistingMarks(artboard, key);

    const group = newMarkGroup(artboard, markName('coordinate', layer.name));
    const arm = 4.5 * f;
    const bw = THEME.dim.bar * f;
    drawRect(
      group,
      { x: x - arm, y: y - bw / 2, width: arm * 2, height: bw },
      { fill: THEME.color.measure }
    );
    drawRect(
      group,
      { x: x - bw / 2, y: y - arm, width: bw, height: arm * 2 },
      { fill: THEME.color.measure }
    );
    // label sits up-left of the origin; flip toward the artboard when cramped
    const pad = THEME.dim.gap * f;
    drawLabel(
      group,
      formatCoordinate(x, y, ctx),
      f,
      measureLabel(),
      (w, h) => {
        const fitsLeft = x - pad - w >= 0;
        const fitsUp = y - pad - h >= 0;
        return {
          x: fitsLeft ? x - pad - w / 2 : x + pad + w / 2,
          y: fitsUp ? y - pad - h / 2 : y + pad + h / 2,
        };
      }
    );
    finalizeMark(group, key);
  });
}
