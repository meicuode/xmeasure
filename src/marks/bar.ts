/**
 * Measurement bar: a thin filled rect spanning the measured distance with a
 * perpendicular tick centered on each endpoint. Pure geometry planning is
 * exported separately so it can be unit-tested without Sketch.
 */
import { Rect } from '../core/geometry';
import { THEME } from '../core/theme';
import { drawRect } from './draw';

export type Orientation = 'h' | 'v';

export interface BarPlan {
  bar: Rect;
  startTick: Rect;
  endTick: Rect;
}

/** Pure: rects for a bar starting at (x,y) spanning `length` along `o`. */
export function planBar(
  x: number,
  y: number,
  length: number,
  o: Orientation,
  f: number
): BarPlan {
  const bw = THEME.dim.bar * f;
  const tick = THEME.dim.tick * f;
  if (o === 'h') {
    return {
      bar: { x, y: y - bw / 2, width: length, height: bw },
      startTick: { x: x - bw / 2, y: y - tick / 2, width: bw, height: tick },
      endTick: {
        x: x + length - bw / 2,
        y: y - tick / 2,
        width: bw,
        height: tick,
      },
    };
  }
  return {
    bar: { x: x - bw / 2, y, width: bw, height: length },
    startTick: { x: x - tick / 2, y: y - bw / 2, width: tick, height: bw },
    endTick: {
      x: x - tick / 2,
      y: y + length - bw / 2,
      width: tick,
      height: bw,
    },
  };
}

export function drawBar(
  group: any,
  x: number,
  y: number,
  length: number,
  o: Orientation,
  f: number,
  color: string = THEME.color.measure
): BarPlan {
  const plan = planBar(x, y, length, o, f);
  drawRect(group, plan.bar, { fill: color });
  drawRect(group, plan.startTick, { fill: color });
  drawRect(group, plan.endTick, { fill: color });
  return plan;
}
