/**
 * Make Exportable — apply platform export-format presets to selected layers
 * so they become downloadable assets in the exported spec.
 */
import UI from 'sketch/ui';
import { requireSelection } from '../core/env';
import { t } from '../core/i18n';
import { isMarkLayer } from './container';

export type PresetName = 'iOS' | 'Android' | 'Web';

export const EXPORT_PRESETS: Record<PresetName, any[]> = {
  iOS: [
    { size: '1x', fileFormat: 'png' },
    { size: '2x', suffix: '@2x', fileFormat: 'png' },
    { size: '3x', suffix: '@3x', fileFormat: 'png' },
  ],
  Android: [
    { size: '1x', prefix: 'drawable-mdpi/', fileFormat: 'png' },
    { size: '1.5x', prefix: 'drawable-hdpi/', fileFormat: 'png' },
    { size: '2x', prefix: 'drawable-xhdpi/', fileFormat: 'png' },
    { size: '3x', prefix: 'drawable-xxhdpi/', fileFormat: 'png' },
    { size: '4x', prefix: 'drawable-xxxhdpi/', fileFormat: 'png' },
  ],
  Web: [
    { size: '1x', fileFormat: 'png' },
    { size: '2x', suffix: '@2x', fileFormat: 'png' },
  ],
};

export function makeExportable(preset?: PresetName): void {
  const env = requireSelection();
  if (!env) return;
  if (preset) {
    apply(env.layers, preset);
    return;
  }
  const names: PresetName[] = ['iOS', 'Android', 'Web'];
  UI.getInputFromUser(
    t('exportable-preset'),
    { type: UI.INPUT_TYPE.selection, possibleValues: names },
    (err: any, value: any) => {
      if (err || !value) return;
      apply(env.layers, value as PresetName);
    }
  );
}

function apply(layers: any[], preset: PresetName): void {
  const formats = EXPORT_PRESETS[preset] || EXPORT_PRESETS.iOS;
  layers.forEach((layer) => {
    if (isMarkLayer(layer)) return;
    try {
      layer.exportFormats = formats;
    } catch (e) {
      // layer type without export support — skip
    }
  });
}
