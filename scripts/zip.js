/**
 * Zips the built plugin for distribution: xmeasure-<version>.zip
 * Cross-platform: PowerShell Compress-Archive on Windows, zip on macOS/Linux.
 * Run `npm run build` first.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const bundle = path.join(root, 'xmeasure.sketchplugin');
const version = require(path.join(root, 'package.json')).version;
const out = path.join(root, `xmeasure-${version}.zip`);

if (!fs.existsSync(bundle)) {
  console.error('xmeasure.sketchplugin not found — run `npm run build` first.');
  process.exit(1);
}
if (fs.existsSync(out)) fs.unlinkSync(out);

if (process.platform === 'win32') {
  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path 'xmeasure.sketchplugin' -DestinationPath 'xmeasure-${version}.zip'"`,
    { cwd: root, stdio: 'inherit' }
  );
} else {
  execSync(`zip -qry "xmeasure-${version}.zip" "xmeasure.sketchplugin"`, {
    cwd: root,
    stdio: 'inherit',
  });
}
console.log(`Packaged: ${out}`);
