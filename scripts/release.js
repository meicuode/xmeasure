/**
 * Cut a release: verify tag matches package.json, commit the version bump,
 * create an annotated tag, and push branch + tag (which triggers the Release
 * workflow → build → zip → GitHub Release). Idempotent-ish; refuses on
 * mismatches instead of guessing.
 *
 * Usage:  node scripts/release.js            (tag = v<package.json version>)
 *         node scripts/release.js v0.1.1      (explicit; must match package.json)
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function git(args, opts = {}) {
  const r = spawnSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: opts.inherit ? 'inherit' : 'pipe',
  });
  return { ok: r.status === 0, out: ((r.stdout || '') + (r.stderr || '')).trim() };
}

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const version = pkg.version;
const tag = (process.argv[2] || `v${version}`).trim();

console.log(`package.json version: ${version}`);
console.log(`release tag:          ${tag}`);

if (tag !== `v${version}`) {
  console.error(
    `\n[!] Tag "${tag}" does not match package.json v${version}.\n` +
      `    Bump "version" in package.json first, or pass the matching tag.`
  );
  process.exit(1);
}

if (!git(['--version']).ok) {
  console.error('[!] git not found in PATH.');
  process.exit(1);
}

// identity must exist (never invent one)
if (!git(['config', 'user.name']).out || !git(['config', 'user.email']).out) {
  console.error('[!] git user.name/user.email not configured. Configure, then re-run.');
  process.exit(1);
}

// tag must not already exist (locally or remotely)
if (git(['rev-parse', '-q', '--verify', `refs/tags/${tag}`]).ok) {
  console.error(`\n[!] Tag ${tag} already exists locally. Delete it or bump the version.`);
  process.exit(1);
}
const remoteTag = git(['ls-remote', '--tags', 'origin', tag]);
if (remoteTag.ok && remoteTag.out) {
  console.error(`\n[!] Tag ${tag} already exists on origin. Bump the version.`);
  process.exit(1);
}

// commit whatever is staged/unstaged relevant to the release (version bump)
git(['add', '-A']);
const clean = git(['diff', '--cached', '--quiet']).ok;
if (!clean) {
  console.log('\n--- commit version bump ---');
  const r = git([
    'commit',
    '-m',
    `chore(release): ${tag}\n\nCo-Authored-By: Claude Fable 5 <noreply@anthropic.com>`,
  ]);
  if (!r.ok) {
    console.error(`[!] commit failed:\n${r.out}`);
    process.exit(1);
  }
  console.log(git(['log', '--oneline', '-1']).out);
} else {
  console.log('working tree clean — no version-bump commit needed');
}

// annotated tag
console.log('\n--- tag ---');
const tagRes = git(['tag', '-a', tag, '-m', `xmeasure ${tag}`]);
if (!tagRes.ok) {
  console.error(`[!] tag failed:\n${tagRes.out}`);
  process.exit(1);
}
console.log(`created ${tag}`);

// push branch then tag
console.log('\n--- push branch ---');
let r = spawnSync('git', ['push', 'origin', 'main'], { cwd: ROOT, stdio: 'inherit' });
if (r.status !== 0) {
  console.error('[!] branch push failed. Resolve, then push the tag manually:');
  console.error(`      git push origin ${tag}`);
  process.exit(1);
}

console.log('\n--- push tag ---');
r = spawnSync('git', ['push', 'origin', tag], { cwd: ROOT, stdio: 'inherit' });
if (r.status !== 0) {
  console.error(`[!] tag push failed. Retry: git push origin ${tag}`);
  process.exit(1);
}

console.log(
  `\nDone. Pushed ${tag}. The Release workflow will build, zip, and publish\n` +
    `the GitHub Release at:\n` +
    `  https://github.com/meicuode/xmeasure/releases/tag/${tag}`
);
