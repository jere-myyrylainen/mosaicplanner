// Checks that the code identifiers and file paths named in AGENTS.md and docs/agents/*.md
// still exist, so the guides do not point at renamed functions, fields, or files.
// An identifier passes when each of its dot-separated segments appears as a whole word in
// at least one root .js or .html file. That includes string values such as shape names.
const assert = require('assert').strict;
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const sources = fs.readdirSync(root)
  .filter(name => /\.(js|html)$/.test(name))
  .map(name => fs.readFileSync(path.join(root, name), 'utf8'))
  .join('\n');
const documents = ['AGENTS.md'].concat(
  fs.readdirSync(path.join(root, 'docs', 'agents')).filter(name => name.endsWith('.md')).sort()
    .map(name => path.join('docs', 'agents', name)));

// Tokens that are legitimately not in the root scripts or files. Keep this list small and
// give each entry a reason.
const ALLOWED = new Map([
  // AGENTS.md forbids adding this file, so it must not exist.
  ['package.json', 'file the repository must not contain'],
  // Git ref and environment variable used by the test runner, not by the app.
  ['origin/main', 'git ref'],
  ['BASE_REF', 'environment variable read by tests/run-all.cjs and tests/cache-versions.test.cjs']
]);

const wordCache = new Map();
const appears = word => {
  if (!wordCache.has(word)) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    wordCache.set(word, new RegExp('(^|[^\\w$-])' + escaped + '($|[^\\w$-])').test(sources));
  }
  return wordCache.get(word);
};

const FILE = /^[\w./-]+\.(js|cjs|html|css|md|json)$/;
const IDENTIFIER = /^[A-Za-z_$][\w$-]*(:[\w-]+)?(\.[A-Za-z_$][\w$-]*)*$/; // allows `xlink:href`

// Returns { kind, value } for a backtick token worth checking, or undefined to skip it.
function classify(token) {
  const command = /^node (tests\/[\w./-]+\.cjs)$/.exec(token); // `node tests/example.test.cjs`
  if (command) return { kind: 'file', value: command[1] };
  if (/^[\w-]+\.mosaic\.json$/.test(token)) return { kind: 'file', value: 'tests/fixtures/' + token }; // a fixture name
  if (/\s|['"`*#?=]|:\/\/|^[.\/-]|\.\.\./.test(token)) return; // prose, strings, globs, CSS or JSON values, flags
  if (FILE.test(token) && /[/]|^[\w-]+\.(js|cjs|html|css|md)$/.test(token)) return { kind: 'file', value: token };
  const call = /^([^()]+)\(.*\)$/.exec(token);
  const name = call ? call[1] : token;
  if (/^[\w./-]+$/.test(name) && name.includes('/')) return { kind: 'file', value: name };
  if (!IDENTIFIER.test(name)) return;
  return { kind: 'identifier', value: name };
}

const problems = [];
let checked = 0;
for (const document of documents) {
  const text = fs.readFileSync(path.join(root, document), 'utf8');
  const tokens = new Set();
  for (const match of text.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\n]+)`/g)) tokens.add(match[1]);
  for (const token of tokens) {
    if (ALLOWED.has(token)) continue;
    const found = classify(token);
    if (!found) continue;
    checked += 1;
    if (found.kind === 'file') {
      if (!fs.existsSync(path.join(root, found.value))) problems.push(document + ': missing file `' + token + '`');
    } else if (fs.existsSync(path.join(root, 'tests', token + '.test.cjs'))) {
      continue; // A test name such as `i18n-messages` stands for tests/i18n-messages.test.cjs.
    } else if (!found.value.split(/[.:]/).every(appears)) {
      problems.push(document + ': `' + token + '` is not in any root .js or .html file');
    }
  }
  // Markdown link targets must resolve relative to the document.
  for (const match of text.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
    if (/^[a-z]+:/.test(match[1])) continue;
    if (!fs.existsSync(path.resolve(root, path.dirname(document), match[1]))) {
      problems.push(document + ': broken link `' + match[1] + '`');
    }
  }
}

assert.ok(checked > 50, 'Only ' + checked + ' references were checked; the scanner may be skipping too much');
assert.deepEqual(problems, [], 'Stale references:\n' + problems.join('\n'));
console.log(checked + ' references checked');
