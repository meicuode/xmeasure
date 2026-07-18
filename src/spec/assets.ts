/**
 * Asset export: renders a layer's declared export formats into the spec's
 * assets/ directory and returns the SMExportable entries for the data file.
 *
 * sketch.export drives formats/scales explicitly from the layer's own
 * exportFormats; files land under Sketch's default naming
 * (`name[@Nx].ext`) and are renamed to `prefix + name + suffix + ext`.
 */
import sketch from 'sketch';
import { SMExportable } from './schema';
import { XExportFormat } from './model';
import { exists, moveFile } from './fs';

export const ASSETS_DIR = 'assets';

function parseScale(size: string): number {
  const m = /^([0-9.]+)x?$/i.exec(String(size).trim());
  const n = m ? Number(m[1]) : NaN;
  return isNaN(n) || n <= 0 ? 1 : n;
}

function defaultExportName(name: string, scale: number, ext: string): string {
  const suffix = scale === 1 ? '' : `@${scale}x`;
  return `${name}${suffix}.${ext}`;
}

export interface AssetSource {
  name: string;
  formats: XExportFormat[];
}

export function exportAssetsFor(
  live: any,
  source: AssetSource,
  exportDir: string
): SMExportable[] {
  const out: SMExportable[] = [];
  const assetsPath = `${exportDir}/${ASSETS_DIR}`;
  source.formats.forEach((fmt) => {
    try {
      const scale = parseScale(fmt.size);
      const ext = (fmt.format || 'png').toLowerCase();
      sketch.export(live, {
        formats: ext,
        scales: String(scale),
        output: assetsPath,
        overwriting: true,
        'save-for-web': true,
      });
      const produced = `${assetsPath}/${defaultExportName(source.name, scale, ext)}`;
      const finalName = `${fmt.prefix || ''}${source.name}${fmt.suffix || ''}.${ext}`;
      const target = `${assetsPath}/${finalName}`;
      if (produced !== target && exists(produced)) {
        moveFile(produced, target);
      }
      out.push({
        name: source.name,
        format: ext,
        path: `${ASSETS_DIR}/${finalName}`,
      });
    } catch (e) {
      // skip formats that fail to render; the rest of the spec continues
    }
  });
  return out;
}
