// Minimal JavaScript scanner for convention tests. It is not a parser: it separates
// code from strings, comments, template text, and regular expression literals well
// enough for the plain scripts in this repository.

const KEYWORDS_BEFORE_EXPRESSION = new Set([
  'return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void',
  'throw', 'instanceof', 'yield', 'await'
]);

// Returns { code, regexes } where code keeps every character position but replaces the
// contents of strings, comments, template text, and regular expressions with spaces.
// Newlines are kept so that offsets map to the same line numbers as the source.
function scan(source) {
  const out = source.split('');
  const regexes = [];
  const blank = (from, to) => {
    for (let i = from; i < to; i += 1) if (out[i] !== '\n') out[i] = ' ';
  };
  // Each entry is a brace depth that returns to template text when it closes.
  const templateStack = [];
  let braceDepth = 0;
  let previous = '';
  let i = 0;

  const readTemplate = start => {
    // `start` points just after a backtick or the closing brace of a substitution.
    let j = start;
    while (j < source.length) {
      const ch = source[j];
      if (ch === '\\') { j += 2; continue; }
      if (ch === '`') { blank(start, j); return { end: j + 1, open: false }; }
      if (ch === '$' && source[j + 1] === '{') { blank(start, j); return { end: j + 2, open: true }; }
      j += 1;
    }
    throw new Error('Unterminated template literal');
  };

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (ch === '/' && next === '/') {
      const end = source.indexOf('\n', i);
      const stop = end === -1 ? source.length : end;
      blank(i, stop);
      i = stop;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end === -1) throw new Error('Unterminated comment');
      blank(i, end + 2);
      i = end + 2;
      continue;
    }
    if (ch === '\'' || ch === '"') {
      let j = i + 1;
      while (j < source.length && source[j] !== ch) {
        if (source[j] === '\\') j += 1;
        if (source[j] === '\n') throw new Error('Unterminated string at offset ' + i);
        j += 1;
      }
      blank(i + 1, j);
      i = j + 1;
      previous = 'value';
      continue;
    }
    if (ch === '`') {
      const result = readTemplate(i + 1);
      if (result.open) templateStack.push(braceDepth);
      i = result.end;
      previous = result.open ? 'punct' : 'value';
      continue;
    }
    if (ch === '/' && previous !== 'value') {
      let j = i + 1;
      let inClass = false;
      while (j < source.length) {
        const c = source[j];
        if (c === '\\') { j += 2; continue; }
        if (c === '\n') throw new Error('Unterminated regular expression at offset ' + i);
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) break;
        j += 1;
      }
      let k = j + 1;
      while (k < source.length && /[a-z]/i.test(source[k])) k += 1;
      regexes.push({ offset: i, body: source.slice(i + 1, j), flags: source.slice(j + 1, k) });
      blank(i + 1, j);
      i = k;
      previous = 'value';
      continue;
    }
    if (ch === '{') {
      braceDepth += 1;
      previous = 'punct';
      i += 1;
      continue;
    }
    if (ch === '}') {
      if (templateStack.length && templateStack[templateStack.length - 1] === braceDepth) {
        templateStack.pop();
        const result = readTemplate(i + 1);
        if (result.open) templateStack.push(braceDepth);
        i = result.end;
        previous = result.open ? 'punct' : 'value';
        continue;
      }
      braceDepth -= 1;
      // A closing brace usually ends a block, after which a slash starts a regex.
      previous = 'punct';
      i += 1;
      continue;
    }
    if (/[A-Za-z_$0-9]/.test(ch)) {
      let j = i;
      while (j < source.length && /[A-Za-z_$0-9.]/.test(source[j]) && !(source[j] === '.' && !/[0-9]/.test(ch))) j += 1;
      const word = source.slice(i, j);
      previous = KEYWORDS_BEFORE_EXPRESSION.has(word) ? 'punct' : 'value';
      i = j;
      continue;
    }
    if (ch === ')' || ch === ']') {
      previous = 'value';
      i += 1;
      continue;
    }
    if (!/\s/.test(ch)) previous = 'punct';
    i += 1;
  }

  return { code: out.join(''), regexes };
}

function lineOf(source, offset) {
  return source.slice(0, offset).split('\n').length;
}

// Returns the source text of the balanced braces that start at `openOffset`.
function balancedBlock(source, openOffset) {
  const { code } = scan(source);
  if (code[openOffset] !== '{') throw new Error('Expected an opening brace');
  let depth = 0;
  for (let i = openOffset; i < code.length; i += 1) {
    if (code[i] === '{') depth += 1;
    else if (code[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(openOffset, i + 1);
    }
  }
  throw new Error('Unbalanced braces');
}

// Lists local stylesheet and script references in an HTML page.
function htmlAssets(html) {
  const assets = [];
  const pattern = /<(script|link)\b[^>]*?\b(src|href)="([^"]+)"[^>]*>/g;
  let match;
  while ((match = pattern.exec(html))) {
    if (match[1] === 'link' && !/rel="stylesheet"/.test(match[0])) continue;
    const url = match[3];
    if (/^(?:[a-z]+:|\/\/|#)/i.test(url)) continue;
    const [file, query = ''] = url.split('?');
    const version = /(?:^|&)v=([^&]*)/.exec(query);
    assets.push({ file, version: version ? version[1] : null, tag: match[0] });
  }
  return assets;
}

module.exports = { scan, lineOf, balancedBlock, htmlAssets };
