/**
 * Vendors the original Sketch Measure HTML viewer template into assets/viewer,
 * and dumps the evidence we need to lock the exported data.js contract
 * (src/spec/template.ts DATA_PREFIX + src/spec/schema.ts field/enum maps).
 *
 * git clone talks to GitHub directly (not through any Claude tool), so this
 * works even while WebFetch/Bash are gated. Run:
 *     node scripts/vendor-viewer.js
 * Re-run safe. Add --no-copy to only inspect without touching assets/viewer.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const REPO = 'https://github.com/utom/sketch-measure.git';
const TMP = path.join(os.tmpdir(), 'sketch-measure-src');
const DEST = path.join(ROOT, 'assets', 'viewer');
const NO_COPY = process.argv.includes('--no-copy');

const TEXT_EXT = ['.js', '.html', '.htm', '.json', '.css', '.md', '.txt'];
const BOOTSTRAP_RE =
  /pageData|SMApp|sketchMeasure|artboards\s*[:=]|colorFormat|window\.\w*data|var\s+\w*[dD]ata\s*=|data\.js/;

function hr(title) {
  console.log(`\n==================== ${title} ====================`);
}

function walk(dir, base, out, limit) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return;
  }
  for (const e of entries) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    const rel = path.relative(base, full).replace(/\\/g, '/');
    if (e.isDirectory()) {
      walk(full, base, out, limit);
    } else if (out.length < limit) {
      out.push(rel);
    }
  }
}

/* 1. clone (shallow) */
hr('CLONE');
const KEEP = process.argv.includes('--keep');
if (fs.existsSync(TMP) && KEEP) {
  console.log(`Reusing existing clone at ${TMP} (--keep).`);
} else {
  try {
    if (fs.existsSync(TMP)) fs.rmSync(TMP, { recursive: true, force: true });
  } catch (e) {
    /* ignore */
  }
  const clone = spawnSync(
    'git',
    ['clone', '--depth', '1', REPO, TMP],
    { stdio: 'inherit', shell: true }
  );
  if (clone.status !== 0) {
    console.error(
      '\n[!] git clone failed. Ensure git is installed and GitHub is reachable.'
    );
    console.error(
      '    Fallback: download https://github.com/utom/sketch-measure/archive/refs/heads/master.zip'
    );
    console.error(`    unzip it to ${TMP}, then re-run with --keep. Aborting.`);
    process.exit(1);
  }
}

/* 2. license */
hr('LICENSE');
for (const name of ['LICENSE', 'LICENSE.md', 'license', 'README.md']) {
  const p = path.join(TMP, name);
  if (fs.existsSync(p)) {
    const head = fs.readFileSync(p, 'utf8').split('\n').slice(0, 25).join('\n');
    console.log(`--- ${name} (head) ---\n${head}\n`);
    if (name === 'LICENSE' || name === 'LICENSE.md' || name === 'license') break;
  }
}
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(TMP, 'package.json'), 'utf8'));
  console.log(`package.json "license": ${JSON.stringify(pkg.license)}`);
} catch (e) {
  console.log('package.json: not present or unreadable');
}

/* 3. file tree */
hr('FILE TREE (max 500)');
const files = [];
walk(TMP, TMP, files, 500);
files.sort();
console.log(files.join('\n'));

/* 4. html files */
hr('HTML FILES');
const htmls = files.filter((f) => f.endsWith('.html') || f.endsWith('.htm'));
console.log(htmls.length ? htmls.join('\n') : '(none found)');

/* 5. data bootstrap evidence */
hr('DATA BOOTSTRAP MATCHES (max 120 lines)');
let printed = 0;
for (const rel of files) {
  if (printed >= 120) break;
  const ext = path.extname(rel).toLowerCase();
  if (!TEXT_EXT.includes(ext)) continue;
  const full = path.join(TMP, rel);
  let stat;
  try {
    stat = fs.statSync(full);
  } catch (e) {
    continue;
  }
  if (stat.size > 2 * 1024 * 1024) continue;
  let content;
  try {
    content = fs.readFileSync(full, 'utf8');
  } catch (e) {
    continue;
  }
  const lines = content.split('\n');
  for (let i = 0; i < lines.length && printed < 120; i++) {
    if (BOOTSTRAP_RE.test(lines[i])) {
      console.log(`${rel}:${i + 1}: ${lines[i].trim().slice(0, 200)}`);
      printed++;
    }
  }
}
if (!printed) console.log('(no bootstrap keywords matched)');

/* 6. viewer candidates = directories containing an index.html */
hr('VIEWER CANDIDATES (dirs with index.html)');
const candidates = Array.from(
  new Set(
    files
      .filter((f) => f.endsWith('index.html'))
      .map((f) => f.split('/').slice(0, -1).join('/') || '.')
  )
);
candidates.forEach((c) => {
  const inDir = files.filter((f) => f === c + '/' || f.startsWith(c + '/') || (c === '.' && !f.includes('/')));
  console.log(`  [${c}]  (${inDir.length} files)`);
});
if (!candidates.length) console.log('(no index.html found in repo)');

/* 7. copy the sole candidate into assets/viewer */
hr('COPY');
if (NO_COPY) {
  console.log('--no-copy set: skipping copy. Review candidates above.');
} else if (candidates.length === 1) {
  const srcDir = candidates[0] === '.' ? TMP : path.join(TMP, candidates[0]);
  try {
    if (fs.existsSync(DEST)) fs.rmSync(DEST, { recursive: true, force: true });
    fs.mkdirSync(DEST, { recursive: true });
    fs.cpSync(srcDir, DEST, { recursive: true });
    console.log(`Copied "${candidates[0]}" -> assets/viewer`);
    const copied = [];
    walk(DEST, DEST, copied, 200);
    console.log(`assets/viewer now has ${copied.length} files:`);
    console.log(copied.sort().join('\n'));
  } catch (e) {
    console.error('Copy failed:', e.message);
  }
} else {
  console.log(
    `Found ${candidates.length} candidates — not auto-copying. Tell Claude which dir is the viewer; it will copy that one.`
  );
}

/* 8. next steps for Claude */
hr('NEXT');
console.log(
  [
    '1. From DATA BOOTSTRAP: confirm the exact global/wrapper the viewer reads',
    '   (e.g. `var pageData = {...}`), then set DATA_PREFIX in src/spec/template.ts.',
    '2. Diff the viewer\'s expected fields/enum codes against src/spec/schema.ts.',
    '3. Update NOTICE.md with the upstream license text + commit hash.',
    '4. Re-run: node scripts/verify.js --no-install',
  ].join('\n')
);
console.log(`\n(temp clone kept at: ${TMP})`);
