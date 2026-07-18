import {
  edgeInsets,
  horizontalGap,
  intersects,
  union,
  verticalGap,
} from '../src/core/geometry';

const A = { x: 0, y: 0, width: 100, height: 50 };
const B = { x: 140, y: 10, width: 60, height: 30 };
const INSIDE = { x: 20, y: 10, width: 40, height: 20 };

describe('geometry', () => {
  test('union', () => {
    expect(union(A, B)).toEqual({ x: 0, y: 0, width: 200, height: 50 });
  });

  test('intersects', () => {
    expect(intersects(A, B)).toBe(false);
    expect(intersects(A, INSIDE)).toBe(true);
  });

  test('horizontal gap between disjoint rects', () => {
    const g = horizontalGap(A, B)!;
    expect(g.gap).toBe(40);
    expect(g.from).toBe(100);
    // shared vertical overlap is [10, 40] → midpoint 25
    expect(g.at).toBe(25);
  });

  test('horizontal gap is order-independent', () => {
    expect(horizontalGap(B, A)!.gap).toBe(40);
  });

  test('no horizontal gap when overlapping on x', () => {
    expect(horizontalGap(A, INSIDE)).toBeNull();
  });

  test('vertical gap between stacked rects', () => {
    const top = { x: 0, y: 0, width: 100, height: 20 };
    const bot = { x: 10, y: 50, width: 100, height: 20 };
    const g = verticalGap(top, bot)!;
    expect(g.gap).toBe(30);
    expect(g.from).toBe(20);
    // shared horizontal overlap is [10, 100] → midpoint 55
    expect(g.at).toBe(55);
  });

  test('edge insets for nested rects (padding case)', () => {
    expect(edgeInsets(A, INSIDE)).toEqual({
      top: 10,
      right: 40,
      bottom: 20,
      left: 20,
    });
  });
});
