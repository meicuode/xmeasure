import { isWebviewPresent } from 'sketch-module-web-view/remote';
import { PANEL_ID, pushStateToPanel } from '../panel/bridge';

/**
 * SelectionChanged.finish fires constantly — bail immediately unless the
 * toolbar panel is actually open.
 */
export function onSelectionChanged() {
  try {
    if (!isWebviewPresent(PANEL_ID)) return;
    pushStateToPanel();
  } catch (e) {
    // never let the action handler throw
  }
}
