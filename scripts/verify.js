/**
 * One-shot verification runner: install → typecheck → build → test.
 * Runs every step even if an earlier one fails, then prints a summary.
 * Usage:  node scripts/verify.js            (full run)
 *         node scripts/verify.js --no-install   (skip npm install)
 */
const { spawnSync } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const skipInstall = process.argv.includes('--no-install');

const steps = [
  { name: 'install', cmd: 'npm install', skip: skipInstall },
  { name: 'typecheck', cmd: 'npm run typecheck' },
  { name: 'build', cmd: 'npm run build' },
  { name: 'test', cmd: 'npm test' },
];

const results = [];
for (const step of steps) {
  if (step.skip) {
    results.push({ name: step.name, status: 'skipped' });
    continue;
  }
  console.log(`\n========== [${step.name}] ${step.cmd} ==========\n`);
  const r = spawnSync(step.cmd, {
    cwd: root,
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });
  results.push({
    name: step.name,
    status: r.status === 0 ? 'ok' : `FAILED (exit ${r.status})`,
  });
}

console.log('\n================ SUMMARY ================');
for (const r of results) {
  console.log(`${r.name.padEnd(10)} ${r.status}`);
}
const failed = results.some((r) => String(r.status).indexOf('FAILED') === 0);
console.log('=========================================\n');
process.exit(failed ? 1 : 0);
