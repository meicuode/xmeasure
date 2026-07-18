/**
 * Copies the specific vendored viewer files from the cloned upstream repo
 * into assets/viewer. The upstream viewer is a single self-contained
 * `template.html` (+ i18n JSONs), not an index.html directory — hence a
 * targeted copy rather than a whole-folder move.
 *
 * Prereq: scripts/vendor-viewer.js has cloned the repo to TMP (kept on disk).
 * Run:  node scripts/vendor-copy.js
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TMP = path.join(os.tmpdir(), 'sketch-measure-src');
const LIB = path.join(
  TMP,
  'Sketch Measure.sketchplugin',
  'Contents',
  'Sketch',
  'library'
);
const DEST = path.join(ROOT, 'assets', 'viewer');

if (!fs.existsSync(LIB)) {
  console.error(
    `[!] Upstream clone not found at:\n    ${LIB}\n    Run: node scripts/vendor-viewer.js first (it clones and keeps the repo).`
  );
  process.exit(1);
}

const jobs = [
  { from: path.join(LIB, 'template.html'), to: path.join(DEST, 'template.html') },
  {
    from: path.join(LIB, 'i18n', 'zh-Hans.json'),
    to: path.join(DEST, 'i18n', 'zh-Hans.json'),
  },
  {
    from: path.join(LIB, 'i18n', 'zh-Hant.json'),
    to: path.join(DEST, 'i18n', 'zh-Hant.json'),
  },
  {
    from: path.join(TMP, 'LICENSE'),
    to: path.join(DEST, 'LICENSE.upstream'),
  },
];

fs.mkdirSync(path.join(DEST, 'i18n'), { recursive: true });
let ok = 0;
for (const j of jobs) {
  try {
    if (!fs.existsSync(j.from)) {
      console.warn(`skip (missing): ${path.relative(TMP, j.from)}`);
      continue;
    }
    fs.copyFileSync(j.from, j.to);
    const kb = (fs.statSync(j.to).size / 1024).toFixed(1);
    console.log(`copied ${path.relative(ROOT, j.to)}  (${kb} KB)`);
    ok++;
  } catch (e) {
    console.error(`fail ${j.from}: ${e.message}`);
  }
}
console.log(`\n${ok}/${jobs.length} files vendored into assets/viewer.`);

// capture the upstream commit for NOTICE provenance
try {
  const head = fs
    .readFileSync(path.join(TMP, '.git', 'HEAD'), 'utf8')
    .trim();
  let commit = head;
  if (head.startsWith('ref:')) {
    const ref = head.slice(4).trim();
    commit = fs.readFileSync(path.join(TMP, '.git', ref), 'utf8').trim();
  }
  console.log(`upstream commit: ${commit}`);
} catch (e) {
  console.log('upstream commit: (unavailable)');
}
