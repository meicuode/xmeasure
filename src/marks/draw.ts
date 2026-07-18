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
    shadows: [],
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
    },
  });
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
