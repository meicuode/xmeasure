/**
 * Typed access to persisted plugin settings (wraps sketch/settings).
 * Commands run in separate bundles, so settings are always read fresh.
 */
import Settings from 'sketch/settings';
import { ColorFormat } from './colors';

export type WidthPlacement = 'top' | 'middle' | 'bottom';
export type HeightPlacement = 'left' | 'middle' | 'right';
export type Edge = 'top' | 'right' | 'bottom' | 'left';
export type PropertyPlacement = 'top' | 'right' | 'bottom' | 'left';
/** where a spacing mark's value label sits relative to its bar */
export type SpacingLabelPlacement = 'top' | 'bottom' | 'left' | 'right';

/** Property keys togglable for the Properties mark (original's set). */
export const PROPERTY_KEYS = [
  'layer-name',
  'style-name',
  'opacity',
  'fill',
  'border',
  'radius',
  'shadow',
  'font-size',
  'font-face',
  'text-color',
  'line-height',
  'character-spacing',
] as const;
export type PropertyKey = (typeof PROPERTY_KEYS)[number];

export interface XmSettings {
  unit: string;
  scale: number;
  remBase: number;
  colorFormat: ColorFormat;
  properties: PropertyKey[];
  widthPlacement: WidthPlacement;
  heightPlacement: HeightPlacement;
  spacingEdges: Edge[];
  spacingLabelPlacement: SpacingLabelPlacement;
  propertyPlacement: PropertyPlacement;
  locale: 'en' | 'zh-cn';
}

export const DEFAULTS: XmSettings = {
  unit: 'px',
  scale: 1,
  remBase: 16,
  colorFormat: 'color-hex',
  // property bubble defaults: fill / opacity / radius only (per user spec)
  properties: ['fill', 'opacity', 'radius'],
  widthPlacement: 'top',
  heightPlacement: 'right',
  spacingEdges: ['top', 'right', 'bottom', 'left'],
  spacingLabelPlacement: 'top',
  propertyPlacement: 'top',
  locale: 'en',
};

const PREFIX = 'xmeasure.';

export function getSetting<K extends keyof XmSettings>(key: K): XmSettings[K] {
  const v = Settings.settingForKey(PREFIX + key);
  return v === undefined || v === null ? DEFAULTS[key] : (v as XmSettings[K]);
}

export function setSetting<K extends keyof XmSettings>(
  key: K,
  value: XmSettings[K]
): void {
  Settings.setSettingForKey(PREFIX + key, value);
}

export function getSettings(): XmSettings {
  const out = {} as XmSettings;
  (Object.keys(DEFAULTS) as (keyof XmSettings)[]).forEach((k) => {
    (out as any)[k] = getSetting(k);
  });
  return out;
}

/* ---- layer-level keys binding marks to their source layers ---- */

export const LAYER_KEYS = {
  kind: 'xmeasure.kind', // 'overlay' | 'size' | 'spacing' | 'property' | 'note' | 'coordinate'
  source: 'xmeasure.source', // source layer id (or 'idA:idB' for 2-layer spacings)
  variant: 'xmeasure.variant', // e.g. 'width-top', 'edge-left'
  note: 'xmeasure.note', // note text on note mark groups
  noteIndex: 'xmeasure.noteIndex',
  noteRect: 'xmeasure.noteRect', // source rect snapshot {x,y,width,height}
  barInfo: 'xmeasure.barInfo', // spacing bar geometry {x,y,length,o}
  labelText: 'xmeasure.labelText', // spacing label string (for redraws)
  labelPlacement: 'xmeasure.labelPlacement', // spacing label side
};

export function layerSetting(layer: any, key: string): any {
  return Settings.layerSettingForKey(layer, key);
}

export function setLayerSetting(layer: any, key: string, value: any): void {
  Settings.setLayerSettingForKey(layer, key, value);
}

/* ---- document-level ---- */

export function documentSetting(document: any, key: string): any {
  return Settings.documentSettingForKey(document, PREFIX + key);
}

export function setDocumentSetting(document: any, key: string, value: any): void {
  Settings.setDocumentSettingForKey(document, PREFIX + key, value);
}
