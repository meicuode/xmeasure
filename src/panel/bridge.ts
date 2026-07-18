/**
 * WebView lifecycle + message bridge for the floating toolbar and the
 * settings window (sketch-module-web-view).
 *
 * webview → plugin:  window.postMessage('xm', {type, payload})
 * plugin  → webview: sendToWebview(id, 'xmPanel.setState({...})')
 */
import BrowserWindow from 'sketch-module-web-view';
import {
  getWebview,
  isWebviewPresent,
  sendToWebview,
} from 'sketch-module-web-view/remote';
import { getColorNames, saveColorNames, storedColorNames } from '../core/color-names';
import { getDocument, message } from '../core/env';
import { t } from '../core/i18n';
import {
  LAYER_KEYS,
  XmSettings,
  getSettings,
  layerSetting,
  setSetting,
} from '../core/settings';
import { isMarkName } from '../marks/container';
import { markCoordinates } from '../marks/coordinate';
import { makeExportable } from '../marks/exportable';
import { markNote } from '../marks/note';
import { markOverlay } from '../marks/overlay';
import { markProperties } from '../marks/property';
import { markSizes } from '../marks/size';
import { markSpacings, repositionSpacingLabel } from '../marks/spacing';
import { toggleHidden, toggleLocked } from '../marks/toggles';
import { exportSpec } from '../spec/export';

export const PANEL_ID = 'xmeasure.toolbar';
export const SETTINGS_ID = 'xmeasure.settings';

/* ---------------- floating toolbar ---------------- */

export function togglePanel(): void {
  if (isWebviewPresent(PANEL_ID)) {
    try {
      getWebview(PANEL_ID).close();
    } catch (e) {
      // already closing
    }
    return;
  }
  const win = new BrowserWindow({
    identifier: PANEL_ID,
    width: 700,
    height: 64,
    // height/width describe the *web content* area, so the native titlebar
    // no longer eats into (and clips) the toolbar row.
    useContentSize: true,
    show: false,
    alwaysOnTop: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    hidesOnDeactivate: true,
    remembersWindowFrame: true,
    title: 'xmeasure',
    backgroundColor: '#FFFFFF',
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.on('xm', (msg: any) => {
    try {
      dispatch(msg || {});
    } catch (e) {
      try {
        log(e);
      } catch (e2) {
        // swallow
      }
    }
  });
  win.loadURL(require('../../resources/panel.html'));
}

function dispatch(msg: { type?: string; payload?: any }): void {
  const payload = msg.payload || {};
  switch (msg.type) {
    case 'run':
      runCommand(String(payload.command || ''), payload);
      pushStateToPanel();
      break;
    case 'set':
      if (payload.key) setSetting(payload.key, payload.value);
      pushStateToPanel();
      break;
    case 'get-state':
      pushStateToPanel();
      break;
    case 'open-settings':
      openSettingsWindow();
      break;
    case 'close':
      try {
        getWebview(PANEL_ID).close();
      } catch (e) {
        // ignore
      }
      break;
    default:
      break;
  }
}

export function runCommand(command: string, payload: any = {}): void {
  switch (command) {
    case 'overlay':
      markOverlay();
      break;
    case 'width':
      markSizes({ mode: 'width', widthPlacement: payload.placement });
      break;
    case 'height':
      markSizes({ mode: 'height', heightPlacement: payload.placement });
      break;
    case 'sizes':
      markSizes({});
      break;
    case 'spacings':
      markSpacings({ edges: payload.edges });
      break;
    case 'spacing-label':
      repositionSpacingLabel(payload.placement || 'top');
      break;
    case 'properties':
      markProperties({ placement: payload.placement });
      break;
    case 'note':
      markNote();
      break;
    case 'coordinates':
      markCoordinates();
      break;
    case 'exportable':
      makeExportable(payload.preset);
      break;
    case 'toggle-hidden':
      toggleHidden();
      break;
    case 'toggle-locked':
      toggleLocked();
      break;
    case 'export-spec':
      exportSpec();
      break;
    default:
      break;
  }
}

export interface PanelState {
  settings: XmSettings;
  selectionCount: number;
  selectionType: string;
  /** true when the selection contains (or is inside) a spacing mark */
  spacingMarkSelected: boolean;
}

export function buildState(): PanelState {
  const settings = getSettings();
  let selectionCount = 0;
  let selectionType = '';
  let spacingMarkSelected = false;
  try {
    const doc = getDocument();
    const sel = doc && doc.selectedLayers;
    const layers = sel && sel.layers ? sel.layers : [];
    selectionCount = layers.length;
    if (selectionCount === 1) selectionType = String(layers[0].type);
    for (let i = 0; i < layers.length && !spacingMarkSelected; i++) {
      let cur = layers[i];
      while (cur && cur.type !== 'Artboard' && cur.type !== 'SymbolMaster' && cur.type !== 'Page') {
        if (
          isMarkName(cur.name) &&
          layerSetting(cur, LAYER_KEYS.kind) === 'spacing'
        ) {
          spacingMarkSelected = true;
          break;
        }
        cur = cur.parent;
      }
    }
  } catch (e) {
    // no document — zeros are fine
  }
  return { settings, selectionCount, selectionType, spacingMarkSelected };
}

export function pushStateToPanel(): void {
  if (!isWebviewPresent(PANEL_ID)) return;
  try {
    sendToWebview(PANEL_ID, `xmPanel.setState(${JSON.stringify(buildState())})`);
  } catch (e) {
    // panel is closing — ignore
  }
}

/* ---------------- settings window ---------------- */

export function openSettingsWindow(): void {
  if (isWebviewPresent(SETTINGS_ID)) {
    try {
      getWebview(SETTINGS_ID).show();
    } catch (e) {
      // ignore
    }
    return;
  }
  const win = new BrowserWindow({
    identifier: SETTINGS_ID,
    width: 400,
    height: 620,
    useContentSize: true,
    show: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    remembersWindowFrame: true,
    title: 'xmeasure Settings',
    backgroundColor: '#FFFFFF',
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.on('xm-settings', (msg: any) => {
    try {
      settingsDispatch(msg || {});
    } catch (e) {
      try {
        log(e);
      } catch (e2) {
        // swallow
      }
    }
  });
  win.loadURL(require('../../resources/settings.html'));
}

function settingsDispatch(msg: { type?: string; payload?: any }): void {
  const payload = msg.payload || {};
  if (msg.type === 'init') {
    const document = getDocument();
    const overrides = document ? storedColorNames(document) : [];
    // getColorNames returns swatches first with overrides appended
    const all = document ? getColorNames(document) : [];
    const swatches = all.slice(0, all.length - overrides.length);
    const state = {
      settings: getSettings(),
      colorNames: overrides,
      swatches,
    };
    try {
      sendToWebview(SETTINGS_ID, `xmSettings.load(${JSON.stringify(state)})`);
    } catch (e) {
      // window gone
    }
    return;
  }
  if (msg.type === 'save') {
    const settings = payload.settings || {};
    (Object.keys(settings) as (keyof XmSettings)[]).forEach((k) => {
      setSetting(k, settings[k]);
    });
    if (Array.isArray(payload.colorNames)) {
      const document = getDocument();
      if (document) {
        saveColorNames(
          document,
          payload.colorNames
            .filter((n: any) => n && n.name && n.color)
            .map((n: any) => ({ name: String(n.name), color: String(n.color) }))
        );
      }
    }
    message(t('settings-saved'));
    pushStateToPanel();
  }
}
