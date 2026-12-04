// Project snapshots are shared by undo, redo, autosave, and rendering, so model code
// must never change them in place. geometry.js runs in strict mode, which makes any
// write to a frozen object throw. Add new model operations to this file.
const assert = require('assert').strict;
const Model = require('../geometry.js');

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze(value[key]);
  }
  return value;
}

const source = Model.demoProject();
const input = JSON.parse(JSON.stringify({
  ...source,
  worktable: 200,
  grid: { ...source.grid, snap: true, snapTiles: true },
  guides: [
    Model.guideFromDrag('line', { x: -50, y: -40 }, { x: 50, y: 40 }),
    Model.guideFromDrag('square', { x: -30, y: -30 }, { x: 30, y: 30 }),
    Model.guideFromDrag('circle', { x: 0, y: 0 }, { x: 60, y: 0 })
  ]
}));
deepFreeze(input);

// The reader must not change the parsed JSON it receives.
const project = deepFreeze(Model.readProject(input));
assert.notEqual(project, input);

const [first, second] = project.pieces;
const tile = project.tiles.find(type => type.id === first.tileId);
const operations = {
  blankProject: () => Model.blankProject(project.tiles),
  pieceGeometry: () => Model.pieceGeometry(tile, first),
  pieceSeam: () => Model.pieceSeam(first, project),
  fitsBoard: () => Model.fitsBoard(project.board, Model.pieceGeometry(tile, first)),
  rotatePieces: () => Model.rotatePieces([first, second], 45),
  splitPiece: () => Model.splitPiece(tile, first, { x: first.x - 100, y: first.y }, { x: first.x + 100, y: first.y }),
  boardGuideAnchors: () => Model.boardGuideAnchors(project.board),
  worktableBounds: () => Model.worktableBounds(project.board, project.worktable, project.worktableHeight),
  gridOrigin: () => Model.gridOrigin(project.grid),
  guideFromDrag: () => Model.guideFromDrag('line', { x: 0, y: 0 }, { x: 10, y: 10 }),
  nearestGuide: () => Model.nearestGuide(project.guides, { x: 0, y: 0 }, 5),
  mirrorPieces: () => Model.mirrorPieces(tile, first, { x: true, y: true }),
  lineSpacing: () => Model.lineSpacing(tile, project.seam, { x: 0, y: 0 }, { x: 50, y: 0 }),
  fillReference: () => Model.fillReference(project, {
    id: 'fill', name: 'fill', source: 'data:image/png;base64,AAAA', pixelWidth: 10, pixelHeight: 10,
    x: 0, y: 0, width: 60, opacity: 1, visible: true
  }, tile, { angle: 30, mask: { columns: 2, rows: 2, data: [1, 0, 1, 1] } }),
  placementIndex: () => {
    const index = new Model.PlacementIndex(project, new Set([first.id]));
    index.accepts(index.geometry(first));
    index.acceptsGroup([index.geometry(first), index.geometry(second)]);
    index.snapPlacement(project, { ...first, x: first.x + 1, y: first.y + 1 }, 5);
    index.nearestSplitStart({ x: second.x, y: second.y }, 5);
    return index;
  }
};

for (const [name, run] of Object.entries(operations)) {
  try {
    run();
  } catch (error) {
    if (error instanceof TypeError && /read only|frozen|not extensible|Cannot (?:assign|add|delete|define)/i.test(error.message)) {
      assert.fail(name + ' changed a frozen project snapshot: ' + error.message);
    }
    throw error;
  }
}

// Operations that return a changed project or pieces must return new objects.
const rotated = Model.rotatePieces([first, second], 45);
assert.notEqual(rotated[0], first);

console.log('Snapshot immutability tests passed (' + Object.keys(operations).length + ' operations).');
