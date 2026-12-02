# Board and grout

[geometry.js](../../geometry.js) owns the board boundary and tile fit checks. [editor.js](../../editor.js) owns the board controls. [board-renderer.js](../../board-renderer.js) draws the board, clip, grid, and grout for both entry points.

Entry points: `openBoardSettings`, `submitBoardSettings`, `changeBoard`, `toggleWorktable`, and `renderWorktablePanel` in `editor.js`. `fitsBoard`, `pointInBoard`, `worktableBounds`, `isOnWorktable`, `pieceSeam`, and `seamOverrides` in `geometry.js`. `renderBoard`, `renderWorktable`, `renderBoardRulers`, `renderGrout`, and `groutStroke` in `board-renderer.js`.

## Preserve these behaviors

### Invariants

- Keep the board centered at the origin, because saved piece coordinates are relative to the board center. A circular board uses equal width and height. For a rounded rectangle, cap the corner radius at half the shorter dimension. `readProject` rejects boards that break these limits. Keep the rendered outline and `fitsBoard` consistent when changing supported shapes.
- Reject board geometry edits that leave any placed tile outside the new boundary, because `readProject` rejects saved pieces that do not fit. Check tile shape and rotation as part of the fit.
- Keep the worktable width fixed in millimetres. Move its pieces by the same offset as the table when the board dimensions change, because `worktableBounds` derives the table position from the board and the reader checks each piece against its surface.
- A piece inherits the project grout width and color wherever it has no override, so files without overrides keep the project defaults.
- Preserve the default grout color when opening files saved before `seamColor` was added.

### Current design

- Use the same board shape and size form for a new project and for **Project → Board settings**. Set the project’s default grout width and color in the same form. Apply its geometry and grout fields in one action.
- Render editor rulers on the top and left of the board's bounding box. Keep 10% ticks and format their values in millimetres from the left or top origin. Use the view's scale to size ruler text and thin crowded labels as space runs out.
- The worktable fills its own panel beside the tile library, or directly below the canvas on narrow screens. Extend the editing area vertically to fill the panel at 100% zoom. Fit and zoom each canvas independently.
- Clip grout to each piece's own surface. The mosaic board remains the clip for reference images.
- Preserve the SVG layer order from board to reference images, grid, grout, tile faces, and custom guides. Keep reference images and grout clipped to the board. Editor previews and selection outlines sit above the shared layers.
- Use the same editor theme color for the bare board and worktable. Keep the grid, guides, and editing marks visible in light and dark themes. Tile and grout colors come from the project.
- Keep grout rendering and placement spacing aligned. Each piece contributes half its own grout width outside its face. A zero width hides that piece’s grout. Changing width redraws grout and affects later placements without repositioning existing pieces.
- Keep both split pieces touching along the cut. Preserve the source piece’s grout overrides in both fragments.

## Check changes

### Always

- Open `tests/fixtures/current-format.mosaic.json` in the editor and the viewer. Check that the rounded board, the grout widths and colors, and the worktable with its pieces look the same in both.
- Open `tests/fixtures/older-format.mosaic.json` and check that the grout uses the default color.
- Resize the board in **Project → Board settings** and undo. Check that the pieces, including those on the worktable, return to their positions.

### When relevant

- When changing board shapes or the board settings form: start a project with each board shape and verify the library is retained. Cancel a new project and a board edit, then apply multiple changed fields and undo them together.
- When changing board fit checks: test tiles near the edge of rectangular, circular, and rounded boards. Try a board resize that would exclude a placed tile.
- When changing rulers or view fitting: check rulers after resizing, changing language, zooming, panning, and fitting the board. At a typical fit, verify values at both ends and at every 10% tick.
- When changing grout rendering or spacing: verify neighboring pieces with different widths and colors, including a piece with zero width. Compare the editor and viewer after saving.
- When changing the gap between surfaces or grout clipping: put tiles near the outer edges of both surfaces and use a grout width larger than the gap between surfaces. Resize the board and undo while a piece is on the worktable.
- When changing worktable visibility: show and hide an occupied worktable. Verify that the board zoom and the worktable tiles stay intact when reopening the panel.
- When changing worktable height or fitting: place a tile in the extra worktable height, then undo, redo, and reopen at a shorter viewport. Confirm the entire placement remains available with the worktable's fit control.
- When changing worktable placement or snapping: run `node tests/worktable.test.cjs` to check fit, snapping, and opening saved pieces on both surfaces.
- When changing grout overrides or inheritance: run `node tests/tile-grout.test.cjs`.
