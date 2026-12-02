// Loads every project in tests/fixtures with the shared reader. The fixtures are generated
// with geometry.js functions and are used for browser and autosave checks (see
// docs/agents/project-files.md). Add a fixture here when a new saved field needs one.
const assert = require('assert').strict;
const fs = require('fs');
const path = require('path');
const Model = require('../geometry.js');

const directory = path.join(__dirname, 'fixtures');
const names = fs.readdirSync(directory).filter(name => name.endsWith('.mosaic.json')).sort();
assert.ok(names.includes('current-format.mosaic.json'), 'Missing current-format fixture');
assert.ok(names.includes('older-format.mosaic.json'), 'Missing older-format fixture');

const load = name => JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8'));
const results = {};

for (const name of names) {
  const raw = load(name);
  const restored = Model.readProject(raw);
  results[name] = { raw, restored };

  // Saving and reading again must not change the project.
  assert.deepEqual(Model.readProject(JSON.parse(JSON.stringify(restored))), restored, name + ' round trip');

  // Repeat the reader's placement check: every piece fits its surface and no two overlap.
  // The reader ignores grout clearance so saved projects stay readable after a grout increase.
  const index = new Model.PlacementIndex({ ...restored, pieces: [] }, undefined, { ignoreSeams: true });
  const types = new Map(restored.tiles.map(tile => [tile.id, tile]));
  for (const piece of restored.pieces) {
    assert.ok(types.has(piece.tileId), name + ': unknown tile type for ' + piece.id);
    const geometry = index.geometry(piece);
    assert.ok(index.accepts(geometry), name + ': piece ' + piece.id + ' does not fit or overlaps');
    index.add(geometry);
  }
}

// Older format: optional fields added later are absent and take their documented defaults.
{
  const { raw, restored } = results['older-format.mosaic.json'];
  for (const field of ['seamColor', 'guides', 'worktable', 'worktableHeight', 'references']) {
    assert.ok(!(field in raw), 'older fixture must not contain ' + field);
  }
  for (const field of ['snapTiles', 'offsetX', 'offsetY', 'guidesVisible']) {
    assert.ok(!(field in raw.grid), 'older fixture must not contain grid.' + field);
  }
  assert.equal(restored.seamColor, '#a9a49b');
  assert.deepEqual(restored.guides, []);
  assert.deepEqual(restored.references, []);
  assert.equal(restored.worktable, undefined);
  assert.equal(restored.worktableHeight, undefined);
  assert.equal(restored.grid.snapTiles, false);
  assert.equal(restored.grid.offsetX, 0);
  assert.equal(restored.grid.offsetY, 0);
  assert.equal(restored.grid.guidesVisible, true);
  assert.ok(restored.tiles.some(tile => tile.shape === 'equilateral'), 'older fixture keeps the equilateral shape');
  assert.ok(restored.pieces.every(piece => piece.outline === undefined && piece.seam === undefined));
}

// Current format: the fixture keeps exercising the features it exists to cover.
{
  const { restored } = results['current-format.mosaic.json'];
  const shapes = new Set(restored.tiles.map(tile => tile.shape));
  for (const shape of ['rectangle', 'circle', 'triangle', 'diamond', 'oval', 'leaf']) {
    assert.ok(shapes.has(shape), 'current fixture lacks a ' + shape + ' tile type');
  }
  assert.ok(restored.pieces.some(piece => piece.outline), 'split piece with outline');
  assert.ok(restored.pieces.some(piece => piece.seam !== undefined), 'per-piece seam override');
  assert.ok(restored.pieces.some(piece => piece.seamColor !== undefined), 'per-piece seam color override');
  assert.deepEqual(restored.guides.map(guide => guide.shape).sort(), ['circle', 'line', 'square']);
  assert.notEqual(restored.grid.offsetX, 0);
  assert.notEqual(restored.grid.offsetY, 0);
  assert.equal(restored.grid.snapTiles, true);
  const table = Model.worktableBounds(restored.board, restored.worktable, restored.worktableHeight);
  assert.ok(restored.pieces.some(piece => Model.isOnWorktable(table, piece)), 'piece on the worktable');
  assert.ok(restored.pieces.some(piece => !Model.isOnWorktable(table, piece)), 'piece on the board');
  const archived = restored.tiles.filter(tile => tile.archived).map(tile => tile.id);
  assert.ok(archived.length && restored.pieces.some(piece => archived.includes(piece.tileId)),
    'archived tile type still used by a piece');
}

console.log(names.length + ' fixtures');
