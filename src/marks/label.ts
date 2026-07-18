/**
 * Value-label factory: auto-sized text on a rounded padded background.
 * The label center depends on the measured size, so callers pass a
 * `centerOf(w, h)` function evaluated after the text is measured.
 */
import { THEME } from '../core/theme';
import { drawRect, drawText, setFrame, frameOf } from './draw';

export interface LabelColors {
  bg: string;
  fg: string;
}

export interface LabelSize {
  width: number;
  height: number;
}

export function drawLabel(
  group: any,
  value: string,
  f: number,
  colors: LabelColors,
  centerOf: (w: number, h: number) => { x: number; y: number }
): LabelSize {
  const d = THEME.dim;
  const text = drawText(group, value, {
    color: colors.fg,
    fontSize: d.fontSize * f,
    alignment: 'center',
  });
  const tf = frameOf(text);
  const w = tf.width + d.labelPadX * 2 * f;
  const h = tf.height + d.labelPadY * 2 * f;
  const center = centerOf(w, h);
  drawRect(
    group,
    { x: center.x - w / 2, y: center.y - h / 2, width: w, height: h },
    { fill: colors.bg, radius: d.labelRadius * f }
  );
  setFrame(text, {
    x: center.x - tf.width / 2,
    y: center.y - tf.height / 2,
    width: tf.width,
    height: tf.height,
  });
  try {
    text.moveToFront();
  } catch (e) {
    // stacking fallback: background may cover text on API drift — visible in QA
  }
  return { width: w, height: h };
}

export function measureLabel(): LabelColors {
  return { bg: THEME.color.measure, fg: THEME.color.labelText };
}

/**
 * Center point for a value label offset to one side of a bar's midpoint,
 * so the label never overlaps the bar. Pure geometry.
 */
export function labelCenterBesideBar(
  midX: number,
  midY: number,
  placement: 'top' | 'bottom' | 'left' | 'right',
  w: number,
  h: number,
  f: number
): { x: number; y: number } {
  const gap = THEME.dim.gap * f;
  switch (placement) {
    case 'top':
      return { x: midX, y: midY - h / 2 - gap };
    case 'bottom':
      return { x: midX, y: midY + h / 2 + gap };
    case 'left':
      return { x: midX - w / 2 - gap, y: midY };
    case 'right':
    default:
      return { x: midX + w / 2 + gap, y: midY };
  }
}
