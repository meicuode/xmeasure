/**
 * Pure unit/length formatting — no Sketch APIs.
 *
 * All stored geometry is in design px. Display value = px / scale, expressed
 * in the configured unit ('rem' additionally divides by remBase).
 */

export interface UnitContext {
  /** display unit suffix: 'px' | 'pt' | 'dp' | 'sp' | 'rem' | custom */
  unit: string;
  /** design scale: 1 for @1x, 2 for @2x designs, etc. */
  scale: number;
  /** px per rem at @1x (default 16) */
  remBase: number;
}

/** Round to `decimals` and strip float noise (187.50000001 → 187.5). */
export function roundTo(value: number, decimals: number = 2): number {
  const p = Math.pow(10, decimals);
  return Math.round(value * p) / p;
}

export function toDisplayValue(px: number, ctx: UnitContext): number {
  const scale = ctx.scale > 0 ? ctx.scale : 1;
  let v = px / scale;
  if (ctx.unit === 'rem') {
    v = v / (ctx.remBase > 0 ? ctx.remBase : 16);
  }
  return roundTo(v, 2);
}

export function formatLength(px: number, ctx: UnitContext): string {
  return `${toDisplayValue(px, ctx)}${ctx.unit}`;
}

export function formatCoordinate(x: number, y: number, ctx: UnitContext): string {
  return `${toDisplayValue(x, ctx)}, ${toDisplayValue(y, ctx)}`;
}

/** '55%' style percentage of a base length (used for percentage marks). */
export function formatPercent(px: number, basePx: number): string {
  if (basePx === 0) return '0%';
  return `${roundTo((px / basePx) * 100, 2)}%`;
}
