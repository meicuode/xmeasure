/**
 * Selection/document guards shared by all runners. Runners never take skpm's
 * `context` — they resolve the document at call time so the webview panel can
 * invoke them long after its own command invocation ended.
 */
import sketch from 'sketch';
import UI from 'sketch/ui';
import { t } from './i18n';

export interface Env {
  document: any;
  selection: any;
  layers: any[];
}

export function getDocument(): any {
  return sketch.getSelectedDocument();
}

/** Selected layers, or null (with a toast) when nothing is selected. */
export function requireSelection(): Env | null {
  const document = getDocument();
  if (!document) return null;
  const selection = document.selectedLayers;
  if (!selection || selection.isEmpty) {
    UI.message(t('select-layer'));
    return null;
  }
  return { document, selection, layers: selection.layers };
}

/** Parent artboard of a layer, or null (with a toast). */
export function requireArtboard(layer: any): any | null {
  const artboard =
    typeof layer.getParentArtboard === 'function'
      ? layer.getParentArtboard()
      : null;
  if (!artboard) {
    UI.message(t('select-artboard-layer'));
    return null;
  }
  return artboard;
}

export function message(text: string): void {
  UI.message(text);
}
