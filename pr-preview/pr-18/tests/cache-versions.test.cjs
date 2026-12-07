// index.html and viewer.html load local scripts and stylesheets with a `?v=` query so
// that browsers and GitHub Pages fetch a new copy after a release.
//
// Always checked:
// - every local script and stylesheet has a `?v=` version
// - a file loaded by both pages uses the same version in both
//
// With BASE_REF set (for example BASE_REF=origin/main), also checked:
// - every loaded file that differs from BASE_REF has a new version in each page
const assert = require('assert').strict;
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { htmlAssets } = require('./support/js-scan.cjs');

const root = path.join(__dirname, '..');
const pages = ['index.html', 'viewer.html'];
const problems = [];

const versions = new Map();
for (const page of pages) {
  for (const asset of htmlAssets(fs.readFileSync(path.join(root, page), 'utf8'))) {
    if (!asset.version) {
      problems.push(page + ' loads ' + asset.file + ' without a ?v= version');
      continue;
    }
    if (!fs.existsSync(path.join(root, asset.file))) problems.push(page + ' loads missing file ' + asset.file);
    if (!versions.has(asset.file)) versions.set(asset.file, new Map());
    versions.get(asset.file).set(page, asset.version);
  }
}

for (const [file, byPage] of versions) {
  const distinct = new Set(byPage.values());
  if (distinct.size > 1) {
    problems.push(file + ' has different versions: ' + [...byPage].map(([page, v]) => page + ' v=' + v).join(', ') +
      '. Use the same version in every page.');
  }
}

const base = process.env.BASE_REF;
if (base) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    git('rev-parse', '--verify', base + '^{commit}');
  } catch (error) {
    throw new Error('BASE_REF ' + base + ' is not available. Fetch it first, for example `git fetch --depth=50 origin main`.');
  }
  const baseVersions = new Map();
  for (const page of pages) {
    let html;
    try {
      html = git('show', base + ':' + page);
    } catch (error) {
      continue; // The page is new on this branch.
    }
    for (const asset of htmlAssets(html)) baseVersions.set(page + ' ' + asset.file, asset.version);
  }
  for (const [file, byPage] of versions) {
    let changed;
    try {
      git('diff', '--quiet', base, '--', file);
      changed = false;
    } catch (error) {
      changed = true;
    }
    // Uncommitted edits count too.
    if (!changed) changed = git('status', '--porcelain', '--', file).trim() !== '';
    if (!changed) continue;
    for (const [page, version] of byPage) {
      const previous = baseVersions.get(page + ' ' + file);
      if (previous !== undefined && previous === version) {
        problems.push(file + ' changed since ' + base + ' but ' + page + ' still loads v=' + version + '. Bump the version in every page.');
      }
    }
  }
}

assert.deepEqual(problems, [], 'Cache version problems:\n' + problems.join('\n'));
console.log('Cache version tests passed' + (base ? ' (compared with ' + base + ').' : '. Set BASE_REF=origin/main to check version bumps.'));
