# Project files and storage

[geometry.js](../../geometry.js) defines the version 1 snapshot in `blankProject` and validates and normalizes imports in `readProject`. [editor.js](../../editor.js) manages history and JSON file input and output. [project-storage.js](../../project-storage.js) manages browser autosave.

Entry points: `exportProject`, `importProject`, `newProject`, `commit`, `useProject`, `undo`, `redo`, and `persist` in `editor.js`. `MosaicStorage.load` and `MosaicStorage.save` in `project-storage.js`. `blankProject`, `readProject`, and `demoProject` in `geometry.js`.

## Preserve these behaviors

### Invariants

- Keep the `.mosaic.json` file self-contained. When adding an optional field, provide a default for older files and validate it before using it in either entry point, so files saved before the field existed still open. Use the same reader for editor import, autosave restoration, and the viewer, so every entry point accepts and rejects the same files.
- Preserve existing piece locations on import. The reader validates fit, references to tile types, and physical overlap without grout clearance so saved projects remain readable after a grout width increase.
- Keep the project defaults in top-level `seam` and `seamColor`. Optional fields of the same names on a piece override each default independently. A library type may store the same fields for new pieces. Copy those fields into a piece when placing it. Files without overrides inherit the project defaults, so older files keep their grout.
- Save diamonds, ovals, and leaves with the `diamond`, `oval`, and `leaf` shape values, which `readProject` accepts. Their width and height are the full dimensions in millimetres before rotation.
- A split piece keeps its original `tileId` and stores an optional convex `outline` in local millimetres before rotation. Validate the ordered vertices, because `readProject` rejects an outline that is not convex, and use them for fit and overlap checks. Pieces without an outline use the library shape and dimensions.
- The optional numeric `worktable` field records the table width in millimetres. The optional `worktableHeight` defaults to the width for older files. Both surfaces use the same piece list and coordinate space. Derive the table bounds from the board dimensions and validate that each piece fits on its surface. Files without a worktable open with only the mosaic board.
- Store extra worktable height when an edit needs it to contain the placed tiles, because the reader validates each piece against the saved surface.
- Hiding the worktable panel leaves the worktable and its pieces in the project.
- Use immutable snapshots for history and persistence, so undo, redo, and autosave see consistent project state.
- Commit the new snapshot of a new project in one action, so undo restores the prior project.
- Keep the current localStorage key and IndexedDB fallback compatible with previous saves, so projects autosaved by earlier versions are still restored. Preserve the behavior that newer saves take precedence when asynchronous writes finish and that a failed restore surfaces the load error.

### Current design

- Window resizing and zoom are editor state.
- Worktable panel visibility is editor state. Opening a saved project with a worktable shows the panel.
- Keep zoom, active tools, selected pieces, and library filters as editor state. The language and library order are separate browser preferences.
- Keep copied pieces and the paste preview in the editor session. Opening or starting a project clears the clipboard. Only committed copies enter the project snapshot and the undo history.
- Collect the project name and board geometry before creating a project. Keep the current tile library.

## Fixtures

`tests/fixtures/` holds saved projects for browser and autosave checks. `tests/fixtures.test.cjs` reads each with `readProject`, round-trips it, and checks its pieces. Neither contains reference images.

- `current-format.mosaic.json`: a current-format project on a rounded board. It has rectangle, circle, triangle, diamond, oval, and leaf pieces, a split piece with an `outline`, per-piece `seam` and `seamColor` overrides, line, square, and circle guides, shifted grid offsets with both snap options on, a worktable with pieces on it, and an archived tile type that pieces still use.
- `older-format.mosaic.json`: a project lacking fields added later. It has no `seamColor`, `guides`, `references`, or `worktable`, and its `grid` has no `snapTiles`, `offsetX`, `offsetY`, or `guidesVisible`. It uses an `equilateral` triangle. The reader gives it the documented defaults.

When you add a saved field, add it to the current-format fixture, keep it out of the older-format fixture, and extend `tests/fixtures.test.cjs` for the default. Edit the JSON or regenerate it with `geometry.js` functions such as `blankProject`, `splitPiece`, and `guideFromDrag`, so the fixture stays valid.

## Check changes

### Always

- Run `node tests/fixtures.test.cjs`.
- Open both fixtures in the editor through the file input. Check that the current-format project shows its guides, worktable, and split piece, and that the older-format project opens with the default grout color and no guides or worktable.
- Export a fixture and import the exported file. Check that the result looks the same and that undo restores the prior project.

### When relevant

- When adding or changing a saved field: round-trip a project through JSON in Node with `blankProject` and `readProject`. Include an older snapshot lacking the new field and an invalid value for that field.
- When changing autosave or storage: refresh the browser after opening each fixture and check that the project is restored. Use a distinct local origin or a test profile when exercising autosave with fixtures.
- When changing project import, export, or creation: test browser refresh and export followed by import. Check that undo restores the prior project after opening or creating a project.
