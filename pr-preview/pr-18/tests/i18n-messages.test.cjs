// Every interface message needs Finnish and English text with matching placeholders,
// and every literal key used by the pages and scripts must exist.
const assert = require('assert').strict;
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { scan, balancedBlock } = require('./support/js-scan.cjs');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

const i18n = read('i18n.js');
const start = i18n.indexOf('const messages = {');
assert.ok(start >= 0, 'i18n.js no longer declares `const messages = {`');
const messages = vm.runInNewContext('(' + balancedBlock(i18n, i18n.indexOf('{', start)) + ')');

const problems = [];
const placeholders = text => (text.match(/\{\w+\}/g) || []).sort().join(' ');
for (const [key, value] of Object.entries(messages)) {
  if (!Array.isArray(value) || value.length !== 2) {
    problems.push(key + ' must be [Finnish, English]');
    continue;
  }
  const [fi, en] = value;
  if (typeof fi !== 'string' || !fi.trim()) problems.push(key + ' has no Finnish text');
  if (typeof en !== 'string' || !en.trim()) problems.push(key + ' has no English text');
  if (typeof fi === 'string' && typeof en === 'string' && placeholders(fi) !== placeholders(en)) {
    problems.push(key + ' has different placeholders: "' + placeholders(fi) + '" and "' + placeholders(en) + '"');
  }
}

// Static markup keys.
for (const page of ['index.html', 'viewer.html']) {
  const html = read(page);
  for (const match of html.matchAll(/\bdata-(?:text|title|aria-label|placeholder)="([^"]+)"/g)) {
    if (!(match[1] in messages)) problems.push(page + ' uses missing key ' + match[1]);
  }
}

// Literal keys passed to the translation function. Keys built at runtime, such as
// t(tool + 'Hint'), cannot be checked here, so do not delete keys that look unused.
for (const file of ['editor.js', 'viewer.js', 'board-renderer.js', 'geometry.js']) {
  const source = read(file);
  const { code } = scan(source);
  // ValidationError messages are shown through the same message table.
  const pattern = /\b(?:I18n\.text|t|new\s+(?:Model\.)?ValidationError)\(\s*(['"])/g;
  let match;
  while ((match = pattern.exec(code))) {
    const quote = match.index + match[0].length - 1;
    const end = source.indexOf(match[1], quote + 1);
    const after = code.slice(end + 1).match(/^\s*([,)])/);
    if (!after) continue; // Concatenated key such as 'prefix' + name.
    const key = source.slice(quote + 1, end);
    if (!(key in messages)) problems.push(file + ' uses missing key ' + key);
  }
}

assert.deepEqual(problems, [], 'Localization problems:\n' + problems.join('\n'));
console.log('Localization tests passed (' + Object.keys(messages).length + ' messages).');
