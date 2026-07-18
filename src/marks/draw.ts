/**
 * Low-level drawing primitives for marks.
 *
 * Coordinate trick used everywhere: a mark group is created at (0,0) inside
 * the artboard, children are placed using artboard coordinates (identical to
 * group-relative while the group sits at the origin), then adjustToFit()
 * tightens the group frame around the children without moving them visually.
 */
import sketch from 'sketch';
import { Rect } from '../core/geometry';
import { THEME } from '../core/theme';

export function newMarkGroup(artboard: any, name: string): any {
  return new sketch.Group({
    parent: artboard,
    name,
    frame: new sketch.Rectangle(0, 0, 1, 1),
  });
}

export interface ShapeStyle {
  fill?: string;
  borderColor?: string;
  borderThickness?: number;
  radius?: number;
  shadow?: { x: number; y: number; blur: number; spread: number; color: string };
}

function buildStyle(style: ShapeStyle): any {
  return {
    fills: style.fill
      ? [{ color: style.fill, fillType: 'Color' }]
      : [],
    borders: style.borderColor
      ? [
          {
            color: style.borderColor,
            thickness: style.borderThickness || 1,
            position: 'Inside',
          },
        ]
      : [],
    shadows: style.shadow
      ? [
          {
            color: style.shadow.color,
            x: style.shadow.x,
            y: style.shadow.y,
            blur: style.shadow.blur,
            spread: style.shadow.spread,
          },
        ]
      : [],
    innerShadows: [],
  };
}

export function drawRect(parent: any, rect: Rect, style: ShapeStyle): any {
  const shape = new sketch.ShapePath({
    parent,
    shapeType: sketch.ShapePath.ShapeType.Rectangle,
    frame: new sketch.Rectangle(rect.x, rect.y, rect.width, rect.height),
    style: buildStyle(style),
  });
  if (style.radius) {
    shape.points.forEach((p: any) => {
      p.cornerRadius = style.radius;
    });
  }
  return shape;
}

export function drawOval(parent: any, rect: Rect, style: ShapeStyle): any {
  return new sketch.ShapePath({
    parent,
    shapeType: sketch.ShapePath.ShapeType.Oval,
    frame: new sketch.Rectangle(rect.x, rect.y, rect.width, rect.height),
    style: buildStyle(style),
  });
}

/**
 * Draw a filled triangle from three absolute points (artboard coords) as a
 * closed ShapePath. Used for the property bubble's tail. `dir` only affects
 * nothing here — geometry is fully specified by the points.
 */
export function drawTriangle(
  parent: any,
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  style: ShapeStyle
): any {
  const minX = Math.min(p1.x, p2.x, p3.x);
  const minY = Math.min(p1.y, p2.y, p3.y);
  const maxX = Math.max(p1.x, p2.x, p3.x);
  const maxY = Math.max(p1.y, p2.y, p3.y);
  const w = Math.max(maxX - minX, 0.01);
  const h = Math.max(maxY - minY, 0.01);
  // SVG path in a 0..1 space, then framed to the bounding box.
  const nx = (p: { x: number; y: number }) => (p.x - minX) / w;
  const ny = (p: { x: number; y: number }) => (p.y - minY) / h;
  const path = `M${nx(p1)} ${ny(p1)} L${nx(p2)} ${ny(p2)} L${nx(p3)} ${ny(p3)} Z`;
  let shape: any;
  try {
    shape = sketch.ShapePath.fromSVGPath(path);
    shape.parent = parent;
    shape.frame = new sketch.Rectangle(minX, minY, w, h);
    shape.style = buildStyle(style);
  } catch (e) {
    // fallback: a small rect if fromSVGPath is unavailable on this version
    shape = drawRect(parent, { x: minX, y: minY, width: w, height: h }, style);
  }
  return shape;
}

export interface TextStyle {
  color: string;
  fontSize: number;
  alignment?: 'left' | 'center' | 'right';
}

/** Creates an auto-sized text layer at (0,0); caller measures & positions. */
export function drawText(parent: any, value: string, style: TextStyle): any {
  const text = new sketch.Text({
    parent,
    text: value,
    style: {
      textColor: style.color,
      fontSize: style.fontSize,
      fontFamily: THEME.fontFamily,
      alignment: style.alignment || 'center',
      // pin metrics so the measured frame is tight around the glyphs:
      // no default tracking, line height == font size.
      kerning: 0,
      lineHeight: style.fontSize,
    },
  });
  // auto-width so adjustToFit shrinks the frame to the rendered text,
  // rather than leaving a wide fixed-width box.
  try {
    text.fixedWidth = false;
  } catch (e) {
    // fixedWidth is the default for new Text; ignore if unsettable
  }
  try {
    text.adjustToFit();
  } catch (e) {
    // adjustToFit should always exist; fall back to the initial frame
  }
  return text;
}

export function setFrame(layer: any, rect: Rect): void {
  layer.frame = new sketch.Rectangle(rect.x, rect.y, rect.width, rect.height);
}

export function frameOf(layer: any): Rect {
  return {
    x: Number(layer.frame.x),
    y: Number(layer.frame.y),
    width: Number(layer.frame.width),
    height: Number(layer.frame.height),
  };
}
