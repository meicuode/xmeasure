/**
 * Toggle Hidden / Toggle Locked over every mark on the current page
 * (marks inside artboards plus any '#' groups loose on the page).
 */
import { getDocument, message } from '../core/env';
import { t } from '../core/i18n';
import { isMarkName } from './container';

function collectPageMarks(page: any): any[] {
  const out: any[] = [];
  if (!page || !page.layers) return out;
  page.layers.forEach((top: any) => {
    if (isMarkName(top.name)) {
      out.push(top);
      return;
    }
    if (
      (top.type === 'Artboard' || top.type === 'SymbolMaster') &&
      top.layers &&
      typeof top.layers.forEach === 'function'
    ) {
      top.layers.forEach((child: any) => {
        if (isMarkName(child.name)) out.push(child);
      });
    }
  });
  return out;
}

export function toggleHidden(): void {
  const document = getDocument();
  if (!document) return;
  const marks = collectPageMarks(document.selectedPage);
  if (!marks.length) return;
  const anyVisible = marks.some((m) => !m.hidden);
  marks.forEach((m) => {
    m.hidden = anyVisible;
  });
  message(anyVisible ? t('marks-hidden') : t('marks-shown'));
}

export function toggleLocked(): void {
  const document = getDocument();
  if (!document) return;
  const marks = collectPageMarks(document.selectedPage);
  if (!marks.length) return;
  const anyUnlocked = marks.some((m) => !m.locked);
  marks.forEach((m) => {
    m.locked = anyUnlocked;
  });
  message(anyUnlocked ? t('marks-locked') : t('marks-unlocked'));
}
