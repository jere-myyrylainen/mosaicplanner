const assert = require('assert').strict;
const Model = require('../geometry.js');

const rectangle = { id: 'rect', name: 'Rect', shape: 'rectangle', width: 20, height: 10, color: '#445566' };
const triangle = { id: 'tri', name: 'Tri', shape: 'triangle', width: 10, height: 12, color: '#665544' };
const circle = { id: 'disc', name: 'Disc', shape: 'circle', width: 10, height: 10, color: '#556644' };
const leaf = { id: 'leaf', name: 'Leaf', shape: 'leaf', width: 8, height: 20, color: '#448866' };
const board = { shape: 'rectangle', width: 200, height: 200, radius: 0 };
const project = { ...Model.blankProject([rectangle, triangle, circle, leaf]), board, seam: 2 };
const piece = (tile, x, y, angle = 0) => ({ tileId: tile.id, x, y, angle });
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, actual + ' != ' + expected);

function sortedPoints(tile, pieceValue) {
  return Model.pieceGeometry(tile, pieceValue).points
    .map(({ x, y }) => [Math.round(x * 1e6) / 1e6 || 0, Math.round(y * 1e6) / 1e6 || 0])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

// Each copy's outline is the exact reflection of the original outline.
for (const tile of [rectangle, triangle, leaf]) {
  const original = piece(tile, 30, 20, 25);
  const [, acrossX, acrossY, acrossBoth] = Model.mirrorPieces(tile, original, { x: true, y: true });
  const reflected = (scaleX, scaleY) => Model.pieceGeometry(tile, original).points
    .map(({ x, y }) => [Math.round(x * scaleX * 1e6) / 1e6 || 0, Math.round(y * scaleY * 1e6) / 1e6 || 0])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const same = (copy, scaleX, scaleY) => {
    const actual = sortedPoints(tile, copy);
    reflected(scaleX, scaleY).forEach((point, i) => { close(actual[i][0], point[0]); close(actual[i][1], point[1]); });
  };
  same(acrossX, -1, 1);
  same(acrossY, 1, -1);
  same(acrossBoth, -1, -1);
}

// Single axes produce one copy, with the original first.
const single = Model.mirrorPieces(rectangle, piece(rectangle, 30, 20, 10), { x: true });
assert.equal(single.length, 2);
assert.deepEqual([single[1].x, single[1].y, single[1].angle], [-30, 20, 350]);
const vertical = Model.mirrorPieces(rectangle, piece(rectangle, 30, 20, 10), { y: true });
assert.deepEqual([vertical[1].x, vertical[1].y, vertical[1].angle], [30, -20, 170]);
assert.equal(Model.mirrorPieces(rectangle, piece(rectangle, 30, 20), {}).length, 1);

// A symmetric tile centred on a mirror line is its own reflection, so no copy is added.
assert.equal(Model.mirrorPieces(rectangle, piece(rectangle, 0, 20), { x: true }).length, 1);
assert.equal(Model.mirrorPieces(triangle, piece(triangle, 0, 20), { x: true }).length, 1);
assert.equal(Model.mirrorPieces(circle, piece(circle, 0, 0), { x: true, y: true }).length, 1);
assert.equal(Model.mirrorPieces(rectangle, piece(rectangle, 0, 30), { x: true, y: true }).length, 2);
// A triangle on the horizontal line points the other way, so its reflection is a separate piece.
assert.equal(Model.mirrorPieces(triangle, piece(triangle, 30, 0), { y: true }).length, 2);

const index = new Model.PlacementIndex(project);
const group = (tile, x, y, angle, axes) =>
  Model.mirrorPieces(tile, piece(tile, x, y, angle), axes).map(member => index.geometry(member));

// Centred on the line: accepted as one piece.
assert.ok(index.acceptsGroup(group(rectangle, 0, 20, 0, { x: true })));
// Straddling the line off-centre: the copy overlaps the original.
assert.ok(!index.acceptsGroup(group(rectangle, 3, 20, 0, { x: true })));
// Rotated on the line: the reflection is a different outline that overlaps.
assert.ok(!index.acceptsGroup(group(rectangle, 0, 20, 30, { x: true })));
// Beside the line with half the grout gap: the copy keeps the full gap.
assert.ok(index.acceptsGroup(group(rectangle, 11, 20, 0, { x: true })));
assert.ok(!index.acceptsGroup(group(rectangle, 10.5, 20, 0, { x: true })));
// A copy that would cross the board edge or hit an existing piece rejects the group.
const blocker = piece(rectangle, -40, 40);
index.add(index.geometry(blocker));
assert.ok(!index.acceptsGroup(group(rectangle, 40, 40, 0, { x: true })));
assert.ok(index.acceptsGroup(group(rectangle, 40, -40, 0, { x: true })));
assert.ok(!index.acceptsGroup(group(rectangle, 40, -40, 0, { x: true, y: true })));

// Accepted groups reopen as valid saved pieces.
const saved = { ...project, pieces: group(rectangle, 50, 60, 20, { x: true, y: true })
  .map((member, i) => ({ ...member.piece, id: 'p' + i })) };
assert.equal(Model.readProject(JSON.parse(JSON.stringify(saved))).pieces.length, 4);

console.log('Mirror placement tests passed.');
