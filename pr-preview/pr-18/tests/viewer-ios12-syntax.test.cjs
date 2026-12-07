// Scripts loaded by viewer.html must run in Safari on iOS 12. Node accepts newer
// syntax, so `node --check` cannot catch these. This test rejects syntax and APIs
// that iOS 12 Safari lacks. It does not prove compatibility; test on a device when one
// is available.
const assert = require('assert').strict;
const fs = require('fs');
const path = require('path');
const { scan, lineOf, htmlAssets } = require('./support/js-scan.cjs');

const root = path.join(__dirname, '..');

// Each rule names the feature and the first Safari version that supports it.
const codeRules = [
  [/\?\.(?!\d)/g, 'optional chaining (?.), Safari 13.1'],
  [/\?\?/g, 'nullish coalescing (??), Safari 13.1'],
  [/(?:\|\||&&)=/g, 'logical assignment (||= or &&=), Safari 14'],
  [/#[A-Za-z_$]/g, 'private class members (#name), Safari 14.1'],
  [/\b\d+_\d/g, 'numeric separators, Safari 13'],
  [/\b\d+n\b/g, 'BigInt literals, Safari 14'],
  [/\bstatic\s*\{/g, 'static initialization blocks, Safari 16.4'],
  [/\bimport\s*\(|\bimport\.meta\b/g, 'dynamic import or import.meta, Safari 11.1+ modules only'],
  [/\.replaceAll\s*\(/g, 'String.prototype.replaceAll, Safari 13.1'],
  [/\.matchAll\s*\(/g, 'String.prototype.matchAll, Safari 13'],
  [/\.at\s*\(/g, 'Array/String.prototype.at, Safari 15.4'],
  [/\.findLast(?:Index)?\s*\(/g, 'Array.prototype.findLast, Safari 15.4'],
  [/\bObject\.fromEntries\b/g, 'Object.fromEntries, Safari 12.1'],
  [/\bObject\.hasOwn\b/g, 'Object.hasOwn, Safari 15.4'],
  [/\bglobalThis\b/g, 'globalThis, Safari 12.1'],
  [/\bPromise\.(?:allSettled|any)\b/g, 'Promise.allSettled or Promise.any, Safari 13 or 14'],
  [/\bstructuredClone\b/g, 'structuredClone, Safari 15.4'],
  [/\bqueueMicrotask\b/g, 'queueMicrotask, Safari 12.1'],
  [/\b(?:ResizeObserver|AbortController)\b/g, 'ResizeObserver or AbortController, Safari 12.1 or later'],
  [/\bPointerEvent\b|['"]pointer(?:down|move|up|cancel)['"]/g, 'Pointer Events, Safari 13'],
  [/\.replaceChildren\s*\(/g, 'Element.replaceChildren, Safari 14'],
  [/\bIntl\.(?:ListFormat|RelativeTimeFormat|DisplayNames|Segmenter)\b/g, 'newer Intl formatters, Safari 14 or later']
];

const regexRules = [
  [body => /\(\?<[=!]/.test(body), 'regular expression lookbehind, Safari 16.4'],
  [(body, flags) => /[dv]/.test(flags), 'regular expression d or v flag, Safari 15 or later']
];

function check(file, source = fs.readFileSync(path.join(root, file), 'utf8')) {
  const { code, regexes } = scan(source);
  const problems = [];
  // Event names are strings, so look for them in the original text as well.
  for (const [pattern, feature] of codeRules) {
    const text = pattern.source.includes('pointer(') ? source : code;
    for (const match of text.matchAll(pattern)) {
      problems.push(file + ':' + lineOf(source, match.index) + ' uses ' + feature);
    }
  }
  for (const regex of regexes) {
    for (const [test, feature] of regexRules) {
      if (test(regex.body, regex.flags)) problems.push(file + ':' + lineOf(source, regex.offset) + ' uses ' + feature);
    }
  }
  return problems;
}

const viewer = fs.readFileSync(path.join(root, 'viewer.html'), 'utf8');
const scripts = htmlAssets(viewer).filter(asset => asset.file.endsWith('.js')).map(asset => asset.file);
assert.ok(scripts.includes('geometry.js') && scripts.includes('viewer.js'), 'viewer.html scripts were not found');

const problems = scripts.flatMap(file => check(file));
assert.deepEqual(problems, [], 'Scripts loaded by viewer.html must run on iOS 12 Safari:\n' + problems.join('\n'));

// Prove the checker still detects violations so that a scanner bug cannot hide them.
const sample = 'const a = b?.c ?? d; s.replaceAll("x", "y"); const r = /(?<=a)b/; const t = `x ${ {a: 1}.a } y`;';
const found = check('sample.js', sample).join('\n');
for (const feature of ['optional chaining', 'nullish coalescing', 'replaceAll', 'lookbehind']) {
  assert.ok(found.includes(feature), 'Checker missed ' + feature);
}

console.log('Viewer iOS 12 syntax tests passed (' + scripts.join(', ') + ').');
