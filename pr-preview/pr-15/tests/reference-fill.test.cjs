// Fill-with-tile model tests (fillReference and maskFromImageData).
const assert = require('assert').strict;
const Model = require('../geometry.js');

const EPS = 1e-7;
const deepFreeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value)) deepFreeze(value[key]);
  }
  return value;
};

const square = { id: 't', name: 'Square', shape: 'rectangle', color: '#336699', width: 10, height: 10 };
const baseBoard = { shape: 'rectangle', width: 300, height: 300, radius: 0 };
const makeProject = (overrides = {}, tiles = [square]) => ({
  version: 1, name: 'Fill', board: baseBoard, seam: 2, seamColor: '#a9a49b',
  grid: { visible: true, size: 12, weight: 0.2, offsetX: 0, offsetY: 0, snap: false, snapTiles: false, guidesVisible: true },
  guides: [], tiles, pieces: [], references: [], ...overrides
});
const makeReference = (width, pixelWidth, pixelHeight, x = 0, y = 0) => ({
  id: 'r', name: 'r', source: 'data:image/png;base64,AAAA', pixelWidth, pixelHeight, x, y, width, opacity: 1, visible: true
});
const refRect = reference => {
  const height = reference.width * reference.pixelHeight / reference.pixelWidth;
  return {
    left: reference.x - reference.width / 2, right: reference.x + reference.width / 2,
    top: reference.y - height / 2, bottom: reference.y + height / 2
  };
};
const withIds = (project, pieces) => ({ ...project, pieces: project.pieces.concat(pieces.map((piece, i) => ({ ...piece, id: 'p' + i }))) });
const tileOf = (project, id) => project.tiles.find(tile => tile.id === id);

function checkValid(project, reference, pieces, { inRect = true } = {}) {
  const combined = withIds(project, pieces);
  const restored = Model.readProject(JSON.parse(JSON.stringify(combined)));
  assert.equal(restored.pieces.length, combined.pieces.length);
  const index = new Model.PlacementIndex(project);
  const rect = refRect(reference);
  pieces.forEach(piece => {
    const geometry = Model.pieceGeometry(tileOf(project, piece.tileId), piece);
    assert.ok(index.accepts(geometry), 'default-seam placement accepted');
    index.add(geometry);
    assert.ok(Model.fitsBoard(project.board, geometry));
    assert.ok(!piece.outline || piece.outline.length <= 12, 'at most 12 outline vertices');
    assert.equal(piece.seam, 0);
    if (inRect) {
      const bounds = geometry.points ? geometry : { minX: geometry.minX, maxX: geometry.maxX, minY: geometry.minY, maxY: geometry.maxY };
      assert.ok(bounds.minX >= rect.left - EPS && bounds.maxX <= rect.right + EPS &&
        bounds.minY >= rect.top - EPS && bounds.maxY <= rect.bottom + EPS, 'inside reference rect');
    }
  });
}

const maskOf = (columns, rows, black) => {
  const data = new Uint8Array(columns * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) data[r * columns + c] = black(c, r) ? 1 : 0;
  return { columns, rows, data };
};

// AC1, AC2
{
  const project = deepFreeze(makeProject());
  const reference = deepFreeze(makeReference(95, 19, 9));
  const result = Model.fillReference(project, reference, square, { angle: 0 });
  assert.equal(result.pieces.length, 50);
  assert.equal(result.truncated, false);
  const cut = result.pieces.filter(piece => piece.outline);
  assert.equal(cut.length, 14);
  assert.equal(result.pieces.length - cut.length, 36);
  const areas = cut.map(piece => {
    const xs = piece.outline.map(point => point.x);
    const ys = piece.outline.map(point => point.y);
    return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)].map(v => Math.round(v * 1e6) / 1e6).sort((a, b) => a - b).join('x');
  });
  assert.equal(areas.filter(a => a === '5x10').length, 13);
  assert.equal(areas.filter(a => a === '5x5').length, 1);
  const uncut = result.pieces.filter(piece => !piece.outline);
  const xs = Array.from(new Set(uncut.map(piece => Math.round(piece.x * 1e6) / 1e6))).sort((a, b) => a - b);
  xs.slice(1).forEach((x, i) => assert.ok(Math.abs(x - xs[i] - 10) < 1e-6));
  checkValid(project, reference, result.pieces);
}

// AC3, AC6
{
  const reference = makeReference(200, 20, 20, 87, 0);
  const rectProject = makeProject({ board: { shape: 'rectangle', width: 200, height: 200, radius: 0 } });
  const circleProject = makeProject({ board: { shape: 'circle', width: 200, height: 200, radius: 0 } });
  const roundedProject = makeProject({ board: { shape: 'rounded', width: 200, height: 200, radius: 40 } });
  for (const project of [rectProject, circleProject, roundedProject]) {
    const result = Model.fillReference(project, reference, square, { angle: 0 });
    assert.ok(result.pieces.some(piece => piece.outline));
    checkValid(project, reference, result.pieces);
    const rotated = Model.fillReference(project, reference, square, { angle: 45 });
    assert.ok(rotated.pieces.length > 0);
    assert.ok(rotated.pieces.every(piece => piece.angle === 45));
    checkValid(project, reference, rotated.pieces);
  }
}

// AC4
{
  const existing = { id: 'e', tileId: 't', x: 5, y: 5, angle: 0 };
  const project = deepFreeze(makeProject({ pieces: [existing] }));
  const reference = deepFreeze(makeReference(100, 20, 10));
  const result = Model.fillReference(project, reference, square, { angle: 0 });
  assert.ok(result.pieces.length > 0 && result.pieces.length < 50);
  assert.ok(!result.pieces.some(piece => Math.abs(piece.x - 5) < 1 && Math.abs(piece.y - 5) < 1));
  checkValid(project, reference, result.pieces);
  assert.equal(project.pieces.length, 1);
}

// AC5
{
  const project = makeProject();
  const reference = makeReference(95, 19, 9);
  const limited = Model.fillReference(project, reference, square, { limit: 10 });
  assert.equal(limited.pieces.length, 10);
  assert.equal(limited.truncated, true);
  assert.equal(Model.fillReference(project, reference, square, { limit: 50 }).truncated, false);
  assert.deepEqual(Model.fillReference(project, reference, square, { limit: 0 }), { pieces: [], truncated: false });
}

// AC7a
{
  const circle = { id: 'c', name: 'Circle', shape: 'circle', color: '#336699', width: 10, height: 10 };
  const project = makeProject({ board: { shape: 'rectangle', width: 300, height: 300, radius: 0 } }, [circle]);
  const reference = makeReference(95, 19, 9);
  const result = Model.fillReference(project, reference, circle, {});
  assert.ok(result.pieces.some(piece => piece.outline));
  assert.ok(result.pieces.some(piece => !piece.outline));
  checkValid(project, reference, result.pieces);
}

// AC7b
{
  const project = makeProject();
  const small = Model.fillReference(project, makeReference(90.1, 901, 900), square, {});
  const big = Model.fillReference(project, makeReference(90.3, 903, 900), square, {});
  assert.equal(small.pieces.length, 81);
  assert.equal(big.pieces.length, 90);
}

// AC8
{
  const project = makeProject({ board: { shape: 'rectangle', width: 100, height: 100, radius: 0 } });
  assert.deepEqual(Model.fillReference(project, makeReference(50, 10, 10, 500, 500), square, {}), { pieces: [], truncated: false });
}

// AC8b
{
  const project = makeProject();
  const reference = makeReference(100, 20, 10);
  const plain = Model.fillReference(project, reference, square, {});
  assert.equal(plain.pieces.length, 50);
  assert.ok(plain.pieces.every(piece => !piece.outline));
  const special = { ...square, id: 's', seam: 4, seamColor: '#AABBCC' };
  const custom = makeProject({}, [special]);
  const result = Model.fillReference(custom, reference, special, {});
  assert.equal(result.pieces.length, 50);
  assert.ok(result.pieces.every(piece => piece.seam === 0 && piece.seamColor === '#aabbcc'));
  assert.equal(Math.round((result.pieces[1].x - result.pieces[0].x) * 1e6) / 1e6, 10);
  const next = makeProject({ pieces: [{ id: 'e', tileId: 't', x: -54, y: 0, angle: 0, seam: 2 }] });
  const beside = Model.fillReference(next, makeReference(100, 20, 10), square, {});
  const index = new Model.PlacementIndex(next);
  beside.pieces.forEach(piece => {
    const geometry = Model.pieceGeometry(square, piece);
    assert.ok(index.accepts(geometry));
    index.add(geometry);
  });
  assert.ok(beside.pieces.length > 0 && beside.pieces.length < 50);
  assert.ok(beside.pieces.every(piece => Model.pieceGeometry(square, piece).minX >= -49 + 1 - EPS || Math.abs(piece.y) > 5));
}

// AC12
{
  const project = makeProject();
  const reference = makeReference(100, 100, 50);
  const mask = maskOf(100, 50, c => c < 45);
  const result = Model.fillReference(project, reference, square, { mask });
  assert.equal(result.pieces.length, 25);
  assert.equal(result.pieces.filter(piece => piece.outline).length, 5);
  result.pieces.forEach(piece => {
    const geometry = Model.pieceGeometry(square, piece);
    assert.ok(geometry.maxX <= -5 + EPS);
  });
  checkValid(project, reference, result.pieces);
}

// AC13
{
  const project = makeProject();
  const reference = makeReference(100, 100, 100);
  const inside = (c, r) => Math.hypot(c + 0.5 - 50, r + 0.5 - 50) <= 30;
  const mask = maskOf(100, 100, inside);
  const result = Model.fillReference(project, reference, square, { mask });
  assert.ok(result.pieces.length > 0);
  result.pieces.forEach(piece => {
    const geometry = Model.pieceGeometry(square, piece);
    geometry.points.forEach(point => assert.ok(Math.hypot(point.x, point.y) <= 30 + Math.SQRT2 + EPS));
  });
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 10; j++) {
      const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => Math.hypot(-50 + (i + a) * 10, -50 + (j + b) * 10));
      const x = -45 + i * 10;
      const y = -45 + j * 10;
      const found = result.pieces.filter(piece => Math.abs(piece.x - x) < 5 && Math.abs(piece.y - y) < 5);
      if (corners.every(distance => distance <= 29)) {
        assert.ok(found.length === 1 && !found[0].outline, 'interior cell uncut');
      }
      let black = false;
      for (let r = j * 10; r < j * 10 + 10; r++) for (let c = i * 10; c < i * 10 + 10; c++) black = black || inside(c, r);
      if (!black) assert.equal(found.length, 0);
    }
  }
  checkValid(project, reference, result.pieces);
}

// AC14
{
  const project = makeProject();
  const reference = makeReference(95, 19, 9);
  const white = maskOf(19, 9, () => false);
  assert.deepEqual(Model.fillReference(project, reference, square, { mask: white }).pieces, []);
  const black = maskOf(19, 9, () => true);
  const withMask = Model.fillReference(project, reference, square, { mask: black });
  const without = Model.fillReference(project, reference, square, {});
  assert.equal(withMask.pieces.length, without.pieces.length);
  withMask.pieces.forEach((piece, i) => {
    const other = without.pieces[i];
    assert.ok(Math.abs(piece.x - other.x) < 1e-9 && Math.abs(piece.y - other.y) < 1e-9);
    assert.equal(Boolean(piece.outline), Boolean(other.outline));
    if (piece.outline) {
      assert.equal(piece.outline.length, other.outline.length);
      piece.outline.forEach((point, k) => {
        assert.ok(Math.abs(point.x - other.outline[k].x) < 1e-9 && Math.abs(point.y - other.outline[k].y) < 1e-9);
      });
    }
  });
  assert.throws(() => Model.fillReference(project, reference, square, { mask: { columns: 3, rows: 3, data: [1, 0] } }), Model.ValidationError);
  assert.throws(() => Model.fillReference(project, reference, square, { mask: { columns: 0, rows: 3, data: [] } }), Model.ValidationError);
}

// AC15
{
  const big = { id: 'b', name: 'Big', shape: 'circle', color: '#336699', width: 40, height: 40 };
  const project = makeProject({ board: { shape: 'circle', width: 100, height: 100, radius: 0 } }, [big]);
  const reference = makeReference(100, 100, 100);
  const mask = maskOf(100, 100, (c, r) => Math.hypot(c + 0.5 - 50, r + 0.5 - 50) <= 45);
  const result = Model.fillReference(project, reference, big, { mask });
  assert.ok(result.pieces.length > 0);
  assert.ok(result.pieces.every(piece => !piece.outline || piece.outline.length <= 12));
  const cells = new Map();
  result.pieces.forEach(piece => {
    if (!piece.outline) return;
    const key = Math.round(Math.round(piece.x / 20)) + '/' + Math.round(piece.y / 20);
    cells.set(key, (cells.get(key) || 0) + 1);
  });
  assert.ok(result.pieces.filter(piece => piece.outline).length > 0);
  checkValid(project, reference, result.pieces);
  // A cell that splits yields several parts: fewer lattice cells than outline pieces.
  const lattice = new Set(result.pieces.filter(piece => piece.outline).map(piece => Math.floor((piece.x + 50) / 40) + '/' + Math.floor((piece.y + 50) / 40)));
  assert.ok(result.pieces.filter(piece => piece.outline).length > lattice.size, 'some cell has two or more parts');
}

// AC16
{
  const data = [0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0, 127, 127, 127, 255, 128, 128, 128, 255];
  const mask = Model.maskFromImageData(data, 5, 1);
  assert.equal(mask.columns, 5);
  assert.equal(mask.rows, 1);
  assert.deepEqual(Array.from(mask.data), [1, 0, 0, 1, 0]);
}

console.log('Reference fill tests passed.');
