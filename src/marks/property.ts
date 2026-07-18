/**
 * Mark Properties — a rounded speech bubble with a tail pointing at the
 * element, listing the enabled style properties (default: fill / opacity /
 * radius). Values only, no property-name prefixes.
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
import {
  drawRect,
  drawText,
  drawTriangle,
  frameOf,
  newMarkGroup,
  setFrame,
} from './draw';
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
  const tail = d.tailH * f; // distance from element edge to the card
  const tailW = d.tailW * f;

  // flip when the bubble would leave the artboard
  let p = placement;
  if (p === 'top' && rect.y - tail - cardH < 0) p = 'bottom';
  else if (p === 'bottom' && bottom(rect) + tail + cardH > artboardSize.height) p = 'top';
  else if (p === 'left' && rect.x - tail - cardW < 0) p = 'right';
  else if (p === 'right' && right(rect) + tail + cardW > artboardSize.width) p = 'left';

  // anchor = midpoint of the element edge the bubble points at
  const anchor = { x: centerX(rect), y: centerY(rect) };
  let card: Rect;
  let t1: { x: number; y: number };
  let t2: { x: number; y: number };
  let t3: { x: number; y: number }; // tip (touches the element)

  if (p === 'top') {
    anchor.y = rect.y;
    card = { x: centerX(rect) - cardW / 2, y: rect.y - tail - cardH, width: cardW, height: cardH };
    t3 = { x: anchor.x, y: rect.y };
    t1 = { x: anchor.x - tailW / 2, y: rect.y - tail };
    t2 = { x: anchor.x + tailW / 2, y: rect.y - tail };
  } else if (p === 'bottom') {
    anchor.y = bottom(rect);
    card = { x: centerX(rect) - cardW / 2, y: bottom(rect) + tail, width: cardW, height: cardH };
    t3 = { x: anchor.x, y: bottom(rect) };
    t1 = { x: anchor.x - tailW / 2, y: bottom(rect) + tail };
    t2 = { x: anchor.x + tailW / 2, y: bottom(rect) + tail };
  } else if (p === 'left') {
    anchor.x = rect.x;
    card = { x: rect.x - tail - cardW, y: centerY(rect) - cardH / 2, width: cardW, height: cardH };
    t3 = { x: rect.x, y: anchor.y };
    t1 = { x: rect.x - tail, y: anchor.y - tailW / 2 };
    t2 = { x: rect.x - tail, y: anchor.y + tailW / 2 };
  } else {
    anchor.x = right(rect);
    card = { x: right(rect) + tail, y: centerY(rect) - cardH / 2, width: cardW, height: cardH };
    t3 = { x: right(rect), y: anchor.y };
    t1 = { x: right(rect) + tail, y: anchor.y - tailW / 2 };
    t2 = { x: right(rect) + tail, y: anchor.y + tailW / 2 };
  }

  // clamp the card within the artboard on the free axis
  if (p === 'top' || p === 'bottom') {
    card.x = Math.max(0, Math.min(card.x, artboardSize.width - cardW));
  } else {
    card.y = Math.max(0, Math.min(card.y, artboardSize.height - cardH));
  }

  // tail first (behind), then the rounded card, then the text on top
  drawTriangle(group, t1, t2, t3, { fill: c.propertyBg });
  drawRect(group, card, {
    fill: c.propertyBg,
    radius: d.bubbleRadius * f,
    shadow: {
      x: 0,
      y: 1 * f,
      blur: 4 * f,
      spread: 0,
      color: '#00000028',
    },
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
