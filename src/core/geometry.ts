/**
 * Rect math. Everything downstream works on plain Rect objects in artboard
 * coordinates; the only Sketch API touched here is frame.changeBasis.
 */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Absolute rect of `layer` in `artboard` coordinates. */
export function absoluteRect(layer: any, artboard: any): Rect {
  if (layer.id === artboard.id) {
    return {
      x: 0,
      y: 0,
      width: Number(artboard.frame.width),
      height: Number(artboard.frame.height),
    };
  }
  const f = layer.frame.changeBasis({ from: layer.parent, to: artboard });
  return {
    x: Number(f.x),
    y: Number(f.y),
    width: Number(f.width),
    height: Number(f.height),
  };
}

export function right(r: Rect): number {
  return r.x + r.width;
}

export function bottom(r: Rect): number {
  return r.y + r.height;
}

export function centerX(r: Rect): number {
  return r.x + r.width / 2;
}

export function centerY(r: Rect): number {
  return r.y + r.height / 2;
}

export function union(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(right(a), right(b)) - x,
    height: Math.max(bottom(a), bottom(b)) - y,
  };
}

export function intersects(a: Rect, b: Rect): boolean {
  return (
    a.x < right(b) && b.x < right(a) && a.y < bottom(b) && b.y < bottom(a)
  );
}

/**
 * Gap analysis between two rects, used by 2-layer spacing marks.
 * - disjoint on an axis → the positive gap between facing edges, plus the
 *   cross-axis position where the bar should sit (center of the shared
 *   overlap range, falling back to the midpoint between centers).
 * - `contained`/intersecting → per-edge insets (padding-style distances).
 */
export interface AxisGap {
  /** distance between facing edges (>= 0) */
  gap: number;
  /** coordinate where the gap starts (end of first rect) */
  from: number;
  /** cross-axis coordinate for bar placement */
  at: number;
}

export function horizontalGap(a: Rect, b: Rect): AxisGap | null {
  const [l, r] = a.x <= b.x ? [a, b] : [b, a];
  const gap = r.x - right(l);
  if (gap < 0) return null;
  const top = Math.max(l.y, r.y);
  const bot = Math.min(bottom(l), bottom(r));
  const at = top < bot ? (top + bot) / 2 : (centerY(l) + centerY(r)) / 2;
  return { gap, from: right(l), at };
}

export function verticalGap(a: Rect, b: Rect): AxisGap | null {
  const [t, btm] = a.y <= b.y ? [a, b] : [b, a];
  const gap = btm.y - bottom(t);
  if (gap < 0) return null;
  const left = Math.max(t.x, btm.x);
  const rgt = Math.min(right(t), right(btm));
  const at = left < rgt ? (left + rgt) / 2 : (centerX(t) + centerX(btm)) / 2;
  return { gap, from: bottom(t), at };
}

/** Edge-to-edge insets when one rect sits inside / overlaps another. */
export interface EdgeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export function edgeInsets(outer: Rect, inner: Rect): EdgeInsets {
  return {
    top: inner.y - outer.y,
    right: right(outer) - right(inner),
    bottom: bottom(outer) - bottom(inner),
    left: inner.x - outer.x,
  };
}
