// Runs every tests/*.test.cjs file and syntax-checks every root script.
// Usage: node tests/run-all.cjs
// Set BASE_REF=origin/main to also require cache version bumps for changed files.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const failures = [];

const run = (label, args) => {
  const result = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
  const output = (result.stdout + result.stderr).trim();
  if (result.status === 0) {
    console.log('ok   ' + label + (output ? ' - ' + output.split('\n').pop() : ''));
  } else {
    failures.push(label);
    console.log('FAIL ' + label + '\n' + output.replace(/^/gm, '     ') + '\n');
  }
};

for (const file of fs.readdirSync(root).filter(name => name.endsWith('.js')).sort()) {
  run('node --check ' + file, ['--check', file]);
}
for (const file of fs.readdirSync(__dirname).filter(name => name.endsWith('.test.cjs')).sort()) {
  run('tests/' + file, [path.join('tests', file)]);
}

if (failures.length) {
  console.log('\n' + failures.length + ' check(s) failed: ' + failures.join(', '));
  process.exit(1);
}
console.log('\nAll checks passed.');
