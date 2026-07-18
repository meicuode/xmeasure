/**
 * Mark Note — numbered badge + sticky-note card attached to a layer.
 * Re-marking the same layer prefills and replaces its note (index kept).
 */
import UI from 'sketch/ui';
import { requireSelection, requireArtboard } from '../core/env';
import { absoluteRect, right } from '../core/geometry';
import { t } from '../core/i18n';
import {
  LAYER_KEYS,
  getSetting,
  layerSetting,
  setLayerSetting,
} from '../core/settings';
import { THEME } from '../core/theme';
import {
  MarkKey,
  finalizeMark,
  isMarkLayer,
  markName,
  marksIn,
  removeExistingMarks,
} from './container';
import { drawOval, drawRect, drawText, frameOf, newMarkGroup, setFrame } from './draw';

export function markNote(): void {
  const env = requireSelection();
  if (!env) return;
  const layer = env.layers.filter((l: any) => !isMarkLayer(l))[0];
  if (!layer) return;
  const artboard = requireArtboard(layer);
  if (!artboard) return;

  const existing = findExistingNote(artboard, String(layer.id));
  const initial = existing ? layerSetting(existing, LAYER_KEYS.note) || '' : '';

  UI.getInputFromUser(
    t('note-prompt'),
    { description: t('note-placeholder'), initialValue: initial },
    (err: any, value: any) => {
      if (err || value === undefined || value === null) return;
      const text = String(value);
      if (!text.trim()) return;
      drawNote(layer, artboard, text, existing);
    }
  );
}

function findExistingNote(artboard: any, sourceId: string): any | null {
  const found = marksIn(artboard).filter(
    (m) =>
      layerSetting(m, LAYER_KEYS.kind) === 'note' &&
      layerSetting(m, LAYER_KEYS.source) === sourceId
  );
  return found.length ? found[0] : null;
}

function nextNoteIndex(artboard: any): number {
  let max = 0;
  marksIn(artboard).forEach((m) => {
    if (layerSetting(m, LAYER_KEYS.kind) !== 'note') return;
    const idx = Number(layerSetting(m, LAYER_KEYS.noteIndex));
    if (!isNaN(idx) && idx > max) max = idx;
  });
  return max + 1;
}

function drawNote(layer: any, artboard: any, text: string, existing: any): void {
  const f = getSetting('scale') || 1;
  const d = THEME.dim;
  const c = THEME.color;
  const rect = absoluteRect(layer, artboard);
  const index = existing
    ? Number(layerSetting(existing, LAYER_KEYS.noteIndex)) || nextNoteIndex(artboard)
    : nextNoteIndex(artboard);

  const key: MarkKey = { kind: 'note', source: String(layer.id) };
  removeExistingMarks(artboard, key);

  const group = newMarkGroup(artboard, markName('note', layer.name));

  const badge = d.noteBadge * f;
  const badgeCenter = { x: right(rect), y: rect.y };
  drawOval(
    group,
    {
      x: badgeCenter.x - badge / 2,
      y: badgeCenter.y - badge / 2,
      width: badge,
      height: badge,
    },
    { fill: c.noteBadge }
  );
  const num = drawText(group, String(index), {
    color: c.noteBadgeText,
    fontSize: (d.fontSize - 2) * f,
    alignment: 'center',
  });
  const nf = frameOf(num);
  setFrame(num, {
    x: badgeCenter.x - nf.width / 2,
    y: badgeCenter.y - nf.height / 2,
    width: nf.width,
    height: nf.height,
  });

  // note card to the right of the badge, flipped left when out of artboard
  const noteText = drawText(group, text, {
    color: c.noteText,
    fontSize: d.fontSize * f,
    alignment: 'left',
  });
  let tf = frameOf(noteText);
  const maxW = d.noteMaxWidth * f;
  if (tf.width > maxW) {
    try {
      noteText.fixedWidth = true;
      setFrame(noteText, { x: tf.x, y: tf.y, width: maxW, height: tf.height });
      noteText.adjustToFit();
      tf = frameOf(noteText);
    } catch (e) {
      // keep single-line text if fixed-width reflow is unavailable
    }
  }
  const cardW = tf.width + d.cardPadX * 2 * f;
  const cardH = tf.height + d.cardPadY * 2 * f;
  const gap = d.gap * f;
  const artW = Number(artboard.frame.width);
  const rightX = badgeCenter.x + badge / 2 + gap;
  const cardX =
    rightX + cardW <= artW ? rightX : badgeCenter.x - badge / 2 - gap - cardW;
  const cardY = badgeCenter.y - cardH / 2;
  drawRect(
    group,
    { x: cardX, y: cardY, width: cardW, height: cardH },
    {
      fill: c.noteBg,
      borderColor: c.noteBorder,
      borderThickness: d.bar * f,
      radius: d.cardRadius * f,
    }
  );
  setFrame(noteText, {
    x: cardX + d.cardPadX * f,
    y: cardY + d.cardPadY * f,
    width: tf.width,
    height: tf.height,
  });
  try {
    noteText.moveToFront();
    num.moveToFront();
  } catch (e) {
    // stacking fallback — visible in QA
  }

  setLayerSetting(group, LAYER_KEYS.note, text);
  setLayerSetting(group, LAYER_KEYS.noteIndex, index);
  setLayerSetting(group, LAYER_KEYS.noteRect, rect);
  finalizeMark(group, key);
}
