/**
 * Viewer template handling for the vendored Sketch Measure viewer.
 *
 * The upstream viewer is a single self-contained `template.html` that ends
 * with `$(function(){ SMApp(<!-- data -->) })` and an `<!-- lang -->` slot.
 * Exporting = read that template, substitute the two placeholders, and write
 * the result as `index.html`. (Upstream `common.js#template()/export()`.)
 */
import { SMData } from './schema';
import { copyDirContents, exists, mkdirp, readTextFile, writeTextFile } from './fs';

/** upstream placeholder tokens: <!-- data --> and <!-- lang --> */
const DATA_TOKEN = '<!-- data -->';
const LANG_TOKEN = '<!-- lang -->';

const VIEWER_DIR = 'viewer';
const TEMPLATE_FILE = 'template.html';

/** Resolve a path inside the plugin bundle's Contents/Resources. */
export function pluginResourcePath(sub: string): string | null {
  try {
    const url = context.plugin.urlForResourceNamed(sub);
    if (url) {
      const p = String(url.path());
      if (p && exists(p)) return p;
    }
  } catch (e) {
    // fall through to manual resolution
  }
  try {
    const root = String(context.plugin.url().path());
    const p = `${root}/Contents/Resources/${sub}`;
    if (exists(p)) return p;
  } catch (e) {
    // fall through
  }
  try {
    const sp = String(context.scriptPath);
    const i = sp.indexOf('.sketchplugin');
    if (i >= 0) {
      const p = `${sp.slice(0, i)}.sketchplugin/Contents/Resources/${sub}`;
      if (exists(p)) return p;
    }
  } catch (e) {
    // no context available
  }
  return null;
}

/** Read the localized `<!-- lang -->` injection for the given locale. */
function langInjection(locale: string): string {
  // upstream ships i18n files named zh-Hans.json / zh-Hant.json, but keys the
  // runtime I18N table by the *web* locale (webI18N: zh-Hans→zh-cn). The viewer
  // then reads I18N[navigator.language]. So: file name uses the Sketch locale,
  // the injected key uses the browser locale.
  const map: Record<string, { file: string; key: string }> = {
    'zh-cn': { file: 'zh-Hans', key: 'zh-cn' },
    'zh-tw': { file: 'zh-Hant', key: 'zh-tw' },
  };
  const entry = map[locale];
  if (!entry) return ''; // English is the template default; no injection needed
  const p = pluginResourcePath(`${VIEWER_DIR}/i18n/${entry.file}.json`);
  if (!p) return '';
  const json = readTextFile(p);
  if (!json) return '';
  return `I18N['${entry.key}'] = ${json}`;
}

/** Escape a JSON string for safe embedding inside an HTML <script> block. */
function safeJson(data: SMData): string {
  return JSON.stringify(data).replace(/<\/script/gi, '<\\/script');
}

/**
 * Render the viewer to `<exportDir>/index.html`. Returns false when the
 * template could not be found (caller then writes the fallback page).
 */
export function writeViewer(
  exportDir: string,
  data: SMData,
  locale: string
): boolean {
  const templatePath = pluginResourcePath(`${VIEWER_DIR}/${TEMPLATE_FILE}`);
  if (!templatePath) return false;
  const template = readTextFile(templatePath);
  if (!template) return false;

  mkdirp(exportDir);
  const html = template
    .replace(LANG_TOKEN, () => langInjection(locale))
    .replace(DATA_TOKEN, () => safeJson(data));
  return writeTextFile(`${exportDir}/index.html`, html);
}

/** Copy any sibling viewer assets (fonts/images) the template references. */
export function copyViewerAssets(exportDir: string): void {
  const dir = pluginResourcePath(`${VIEWER_DIR}/assets`);
  if (dir && exists(dir)) copyDirContents(dir, `${exportDir}/assets-viewer`);
}

/**
 * Minimal fallback page when the vendored template is absent, so an export is
 * still inspectable (artboard previews). Data is inlined for reference.
 */
export function writeFallbackIndex(exportDir: string, data: SMData): void {
  const rows = data.artboards
    .map(
      (a) =>
        `<figure><img src="${a.imagePath}" alt="${escapeHtml(a.name)}" style="max-width:100%"><figcaption>${escapeHtml(a.name)} — ${a.width}×${a.height}</figcaption></figure>`
    )
    .join('\n');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>xmeasure spec</title>
<style>body{font:14px/1.6 -apple-system,'Helvetica Neue',Arial,sans-serif;margin:24px;background:#f5f5f5;color:#333}figure{background:#fff;padding:12px;border:1px solid #ddd;margin:0 0 24px}figcaption{margin-top:8px;color:#888}</style>
</head>
<body>
<h1>xmeasure spec (fallback viewer)</h1>
<p>The interactive viewer template was not bundled with this build.</p>
${rows}
<script>window.__xmeasure = ${JSON.stringify(data).replace(/<\/script/gi, '<\\/script')};</script>
</body>
</html>
`;
  writeTextFile(`${exportDir}/index.html`, html);
}

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
