/**
 * Git init + commit + push to GitHub (SSH), idempotent — safe to re-run.
 * Usage:  node scripts/git-push.js
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const REMOTE = 'git@github.com:meicuode/xmeasure.git';

function git(args, opts = {}) {
  const r = spawnSync('git', args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: opts.inherit ? 'inherit' : 'pipe',
  });
  return {
    ok: r.status === 0,
    out: ((r.stdout || '') + (r.stderr || '')).trim(),
  };
}

function step(name, fn) {
  console.log(`\n--- ${name} ---`);
  const result = fn();
  if (result !== undefined) console.log(result);
}

/* 0. git available? */
if (!git(['--version']).ok) {
  console.error('[!] git not found in PATH.');
  process.exit(1);
}

/* 1. init (main branch) */
step('init', () => {
  if (fs.existsSync(path.join(ROOT, '.git'))) return 'already a git repo';
  let r = git(['init', '-b', 'main']);
  if (!r.ok) {
    // older git without -b
    git(['init']);
    git(['branch', '-M', 'main']);
  }
  return git(['rev-parse', '--abbrev-ref', 'HEAD']).out || 'initialized';
});

/* 2. identity check — never invent one */
step('identity', () => {
  const name = git(['config', 'user.name']).out;
  const email = git(['config', 'user.email']).out;
  if (!name || !email) {
    console.error(
      '[!] git user identity is not configured. Run:\n' +
        '      git config --global user.name  "Your Name"\n' +
        '      git config --global user.email "you@example.com"\n' +
        '    then re-run: node scripts/git-push.js'
    );
    process.exit(1);
  }
  return `${name} <${email}>`;
});

/* 3. stage everything (respects .gitignore) */
step('add', () => {
  git(['add', '-A']);
  const s = git(['status', '--short']).out;
  const lines = s ? s.split('\n') : [];
  return lines.length
    ? `${lines.length} paths staged:\n${lines.slice(0, 15).join('\n')}${lines.length > 15 ? '\n…' : ''}`
    : 'nothing new to stage';
});

/* 4. commit (skip cleanly when nothing staged) */
step('commit', () => {
  const staged = git(['diff', '--cached', '--quiet']);
  if (staged.ok) return 'nothing to commit (working tree clean)';
  // Custom subject via CLI arg; falls back to the initial-import message.
  const custom = process.argv.slice(2).join(' ').trim();
  const msg = custom
    ? `${custom}\n\nCo-Authored-By: Claude Fable 5 <noreply@anthropic.com>`
    : 'xmeasure: Sketch Measure-compatible plugin for latest Sketch\n' +
      '\n' +
      'Full mark suite (overlay/sizes/spacings/properties/notes/coordinates),\n' +
      'exportable presets, toggles, color names, settings & toolbar webviews,\n' +
      'and spec export rendering the vendored MIT Sketch Measure viewer\n' +
      '(SMApp data contract aligned with upstream common.js field-by-field).\n' +
      'skpm + TypeScript; pure logic covered by 45 Jest tests.\n' +
      '\n' +
      'Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>';
  const r = git(['commit', '-m', msg]);
  if (!r.ok) {
    console.error(`[!] commit failed:\n${r.out}`);
    process.exit(1);
  }
  return git(['log', '--oneline', '-1']).out;
});

/* 5. remote */
step('remote', () => {
  const existing = git(['remote', 'get-url', 'origin']);
  if (!existing.ok) {
    git(['remote', 'add', 'origin', REMOTE]);
  } else if (existing.out !== REMOTE) {
    git(['remote', 'set-url', 'origin', REMOTE]);
  }
  return git(['remote', 'get-url', 'origin']).out;
});

/* 5.5 ensure the branch is named main (pre-existing repos may be on master) */
step('branch', () => {
  const r = git(['branch', '-M', 'main']);
  if (!r.ok) {
    console.error(`[!] branch rename failed:\n${r.out}`);
    process.exit(1);
  }
  return git(['rev-parse', '--abbrev-ref', 'HEAD']).out;
});

/* 6. push */
step('push', () => {
  console.log('pushing to origin/main (SSH)…');
  const r = spawnSync('git', ['push', '-u', 'origin', 'main'], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  if (r.status !== 0) {
    console.error(
      '\n[!] push failed. Common causes:\n' +
        '    - SSH key not set up for GitHub (test: ssh -T git@github.com)\n' +
        '    - repo meicuode/xmeasure does not exist yet → create it EMPTY on\n' +
        '      github.com (no README/license), then re-run this script\n' +
        '    - remote has commits → re-run after: git pull --rebase origin main'
    );
    process.exit(1);
  }
  return 'pushed: origin/main';
});

console.log('\nDone.');
