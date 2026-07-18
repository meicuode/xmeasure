/**
 * Mark Properties — callout card with a leader line, listing the layer's
 * style properties per the enabled-properties setting.
 */
import { colorNameMap, getColorNames } from '../core/color-names';
import { requireSelection, requireArtboard } from '../core/env';
import {
  Rect,
  absoluteRect,
  bottom,
  centerX,
  centerY,
  right,
} from '../core/geometry';
import { PropertyPlacement, getSettings } from '../core/settings';
import { THEME } from '../core/theme';
import { extractLayer } from '../spec/extract';
import {
  MarkKey,
  finalizeMark,
  isMarkLayer,
  markName,
  removeExistingMarks,
} from './container';
import { drawRect, drawText, frameOf, newMarkGroup, setFrame } from './draw';
import { propertyLines } from './property-lines';

export interface PropertyOptions {
  placement?: PropertyPlacement;
}

export function markProperties(options: PropertyOptions = {}): void {
  const env = requireSelection();
  if (!env) return;
  const s = getSettings();
  const placement = options.placement || s.propertyPlacement;
  const f = s.scale || 1;
  const colorNames = colorNameMap(getColorNames(env.document));

  env.layers.forEach((layer: any) => {
    if (isMarkLayer(layer)) return;
    const artboard = requireArtboard(layer);
    if (!artboard) return;
    const rect = absoluteRect(layer, artboard);
    const data = extractLayer(layer, artboard);
    const lines = propertyLines(data, {
      properties: s.properties,
      colorFormat: s.colorFormat,
      unit: { unit: s.unit, scale: s.scale, remBase: s.remBase },
      colorNames,
    });
    if (!lines.length) return;

    const key: MarkKey = { kind: 'property', source: String(layer.id) };
    removeExistingMarks(artboard, key);
    const group = newMarkGroup(artboard, markName('property', layer.name));
    drawCallout(group, rect, lines.join('\n'), placement, f, {
      width: Number(artboard.frame.width),
      height: Number(artboard.frame.height),
    });
    finalizeMark(group, key);
  });
}

function drawCallout(
  group: any,
  rect: Rect,
  textValue: string,
  placement: PropertyPlacement,
  f: number,
  artboardSize: { width: number; height: number }
): void {
  const d = THEME.dim;
  const c = THEME.color;
  const text = drawText(group, textValue, {
    color: c.propertyText,
    fontSize: d.fontSize * f,
    alignment: 'left',
  });
  const tf = frameOf(text);
  const cardW = tf.width + d.cardPadX * 2 * f;
  const cardH = tf.height + d.cardPadY * 2 * f;
  const leader = d.leader * f;

  // flip when the card would leave the artboard
  let p = placement;
  if (p === 'right' && right(rect) + leader + cardW > artboardSize.width) p = 'left';
  else if (p === 'left' && rect.x - leader - cardW < 0) p = 'right';
  else if (p === 'bottom' && bottom(rect) + leader + cardH > artboardSize.height) p = 'top';
  else if (p === 'top' && rect.y - leader - cardH < 0) p = 'bottom';

  let card: Rect;
  let line: Rect;
  const bw = d.bar * f;
  if (p === 'right') {
    card = { x: right(rect) + leader, y: centerY(rect) - cardH / 2, width: cardW, height: cardH };
    line = { x: right(rect), y: centerY(rect) - bw / 2, width: leader, height: bw };
  } else if (p === 'left') {
    card = { x: rect.x - leader - cardW, y: centerY(rect) - cardH / 2, width: cardW, height: cardH };
    line = { x: rect.x - leader, y: centerY(rect) - bw / 2, width: leader, height: bw };
  } else if (p === 'bottom') {
    card = { x: centerX(rect) - cardW / 2, y: bottom(rect) + leader, width: cardW, height: cardH };
    line = { x: centerX(rect) - bw / 2, y: bottom(rect), width: bw, height: leader };
  } else {
    card = { x: centerX(rect) - cardW / 2, y: rect.y - leader - cardH, width: cardW, height: cardH };
    line = { x: centerX(rect) - bw / 2, y: rect.y - leader, width: bw, height: leader };
  }

  drawRect(group, line, { fill: c.leader });
  drawRect(group, card, {
    fill: c.propertyBg,
    borderColor: c.propertyBorder,
    borderThickness: bw,
    radius: d.cardRadius * f,
  });
  setFrame(text, {
    x: card.x + d.cardPadX * f,
    y: card.y + d.cardPadY * f,
    width: tf.width,
    height: tf.height,
  });
  try {
    text.moveToFront();
  } catch (e) {
    // stacking fallback — caught in on-Mac QA
  }
}
