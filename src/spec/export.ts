/**
 * Export Spec — the full pipeline:
 *   scope → destination folder (NSOpenPanel doubles as the sandbox grant) →
 *   per artboard: hide marks, render preview PNG, walk & extract layers
 *   (assets exported inline, symbol-master slices deduped), collect notes,
 *   restore → slices & colors summary → render the vendored viewer template
 *   into index.html (upstream SMApp contract) → reveal in Finder.
 */
import sketch from 'sketch';
import { smColor } from '../core/colors';
import { getColorNames } from '../core/color-names';
import { getDocument, message } from '../core/env';
import { Rect } from '../core/geometry';
import { t } from '../core/i18n';
import { LAYER_KEYS, getSettings, layerSetting } from '../core/settings';
import { isMarkName } from '../marks/container';
import { exportAssetsFor } from './assets';
import { exists, mkdirp, moveFile, openInFinder } from './fs';
import { XLayerData } from './model';
import {
  SMArtboardJSON,
  SMData,
  SMLayerJSON,
  SMNote,
  SMSliceJSON,
  encodeLayer,
  encodeRect,
  htmlEncode,
  slugify,
} from './schema';
import { writeFallbackIndex, writeViewer } from './template';
import { walkArtboard } from './walker';

const PREVIEW_DIR = 'preview';
const PREVIEW_SCALE = 2;

export function exportSpec(): void {
  const document = getDocument();
  if (!document) return;
  const page = document.selectedPage;

  const artboards = resolveScope(document, page);
  if (!artboards.length) {
    message(t('no-artboards'));
    return;
  }

  const dir = chooseExportDir(document);
  if (!dir) return;
  mkdirp(dir);
  message(t('exporting'));

  const s = getSettings();
  const colors: { name: string; color: any }[] = [];
  getColorNames(document).forEach((n) => {
    const c = smColor(n.color);
    if (c) colors.push({ name: n.name, color: c });
  });
  const data: SMData = {
    scale: String(s.scale),
    unit: s.unit,
    colorFormat: s.colorFormat,
    artboards: [],
    slices: [],
    colors,
  };

  // dedupe slice assets per source (symbol masters shared by many instances)
  const sliceCache: Record<string, SMSliceJSON> = {};

  artboards.forEach((ab: any) => {
    try {
      data.artboards.push(exportArtboard(ab, page, dir, data.slices, sliceCache));
    } catch (e) {
      // continue with the remaining artboards
    }
  });

  const hasViewer = writeViewer(dir, data, s.locale);
  if (!hasViewer) writeFallbackIndex(dir, data);
  openInFinder(dir);
  message(t('export-done'));
}


/* ---------- scope & destination ---------- */

function isArtboardLike(l: any): boolean {
  return l && (l.type === 'Artboard' || l.type === 'SymbolMaster');
}

function resolveScope(document: any, page: any): any[] {
  const selected: any[] = [];
  try {
    document.selectedLayers.layers.forEach((l: any) => {
      if (isArtboardLike(l)) selected.push(l);
      else if (l.getParentArtboard && l.getParentArtboard()) {
        const ab = l.getParentArtboard();
        if (selected.indexOf(ab) === -1) selected.push(ab);
      }
    });
  } catch (e) {
    // selection unreadable — fall back to the whole page
  }
  if (selected.length) return selected;
  const all: any[] = [];
  try {
    page.layers.forEach((l: any) => {
      if (isArtboardLike(l)) all.push(l);
    });
  } catch (e) {
    // no page layers
  }
  return all;
}

function documentBaseName(document: any): string {
  try {
    const p = document.path ? String(document.path) : '';
    if (p) {
      const base = p.split('/').pop() || '';
      return base.replace(/\.sketch$/i, '') || 'Untitled';
    }
  } catch (e) {
    // unsaved document
  }
  return 'Untitled';
}

function chooseExportDir(document: any): string | null {
  try {
    const panel = NSOpenPanel.openPanel();
    panel.setCanChooseDirectories(true);
    panel.setCanChooseFiles(false);
    panel.setCanCreateDirectories(true);
    panel.setPrompt('Export Spec');
    const response = Number(panel.runModal());
    if (response !== 1) {
      message(t('export-cancelled'));
      return null;
    }
    const base = String(panel.URL().path());
    const name = documentBaseName(document).replace(/[/\\:*?"<>|]/g, '-');
    return `${base}/${name}-spec`;
  } catch (e) {
    message(t('export-cancelled'));
    return null;
  }
}

/* ---------- per artboard ---------- */

function exportArtboard(
  artboard: any,
  page: any,
  dir: string,
  slicesOut: SMSliceJSON[],
  sliceCache: Record<string, SMSliceJSON>
): SMArtboardJSON {
  const hiddenStates: { layer: any; hidden: boolean }[] = [];
  let bgTouched = false;

  try {
    // hide marks for the clean preview render
    artboard.layers.forEach((l: any) => {
      if (isMarkName(l.name)) {
        hiddenStates.push({ layer: l, hidden: !!l.hidden });
        l.hidden = true;
      }
    });
    try {
      if (
        artboard.background &&
        artboard.background.enabled &&
        !artboard.background.includedInExport
      ) {
        artboard.background.includedInExport = true;
        bgTouched = true;
      }
    } catch (e) {
      // background API drift — preview may lack the canvas color
    }

    // upstream slug = toSlug(page.name + ' ' + artboard.name)
    const slug = slugify(
      `${page && page.name ? page.name : ''} ${artboard.name}`,
      String(artboard.id)
    );
    const imagePath = renderPreview(artboard, dir, slug);

    const layers: SMLayerJSON[] = [];
    walkArtboard(artboard, (dataLayer: XLayerData, live: any) => {
      const encoded = encodeLayer(dataLayer);

      // Exportable sources: the layer's own formats, or — for symbol
      // instances — the master's (upstream getSlice exports the master and
      // dedupes by the master's objectID).
      const viaMaster = !dataLayer.exportFormats.length && dataLayer.masterExportFormats;
      const formats = viaMaster
        ? dataLayer.masterExportFormats!
        : dataLayer.exportFormats;

      if (formats.length) {
        const cacheKey = viaMaster && dataLayer.masterId ? dataLayer.masterId : dataLayer.id;
        if (sliceCache[cacheKey]) {
          encoded.exportable = sliceCache[cacheKey].exportable;
        } else {
          const liveTarget = viaMaster && live.master ? live.master : live;
          encoded.exportable = exportAssetsFor(
            liveTarget,
            { name: dataLayer.name, formats },
            dir
          );
          const slice: SMSliceJSON = {
            name: dataLayer.name,
            objectID: cacheKey,
            rect: encodeRect(dataLayer.rect),
            exportable: encoded.exportable,
          };
          sliceCache[cacheKey] = slice;
          slicesOut.push(slice);
        }
      }
      layers.push(encoded);
    });

    return {
      pageName: htmlEncode(String(page && page.name ? page.name : '')),
      pageObjectID: String(page && page.id ? page.id : ''),
      name: htmlEncode(String(artboard.name)),
      slug,
      objectID: String(artboard.id),
      width: Math.round(Number(artboard.frame.width)),
      height: Math.round(Number(artboard.frame.height)),
      imagePath,
      layers,
      notes: collectNotes(artboard),
    };
  } finally {
    hiddenStates.forEach((h) => {
      try {
        h.layer.hidden = h.hidden;
      } catch (e) {
        // leave as-is
      }
    });
    if (bgTouched) {
      try {
        artboard.background.includedInExport = false;
      } catch (e) {
        // leave as-is
      }
    }
  }
}

function renderPreview(artboard: any, dir: string, slug: string): string {
  const previewPath = `${dir}/${PREVIEW_DIR}`;
  mkdirp(previewPath);
  sketch.export(artboard, {
    formats: 'png',
    scales: String(PREVIEW_SCALE),
    output: previewPath,
    overwriting: true,
    'save-for-web': true,
    'use-id-for-name': true,
  });
  // normalize whatever filename Sketch produced to "<slug>.png"
  const id = String(artboard.id);
  const target = `${previewPath}/${slug}.png`;
  const candidates = [
    `${previewPath}/${id}@${PREVIEW_SCALE}x.png`,
    `${previewPath}/${id}.png`,
    `${previewPath}/${String(artboard.name)}@${PREVIEW_SCALE}x.png`,
    `${previewPath}/${String(artboard.name)}.png`,
  ];
  for (const c of candidates) {
    if (c !== target && exists(c)) {
      moveFile(c, target);
      break;
    }
  }
  // upstream: imagePath = "preview/" + encodeURI(slug) + ".png"
  return `${PREVIEW_DIR}/${encodeURI(slug)}.png`;
}

function collectNotes(artboard: any): SMNote[] {
  const notes: SMNote[] = [];
  try {
    artboard.layers.forEach((l: any) => {
      if (!isMarkName(l.name)) return;
      if (layerSetting(l, LAYER_KEYS.kind) !== 'note') return;
      const text = layerSetting(l, LAYER_KEYS.note);
      if (!text) return;
      const stored = layerSetting(l, LAYER_KEYS.noteRect) as Rect | undefined;
      const rect: Rect = stored && typeof stored.x === 'number'
        ? stored
        : {
            x: Number(l.frame.x),
            y: Number(l.frame.y),
            width: Number(l.frame.width),
            height: Number(l.frame.height),
          };
      notes.push({
        rect: encodeRect(rect),
        note: htmlEncode(String(text)).replace(/\n/g, '<br>'),
      });
    });
  } catch (e) {
    // notes are optional
  }
  return notes;
}
