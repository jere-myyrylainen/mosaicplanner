# Tile library

[editor.js](../../editor.js) owns the tile dialog, filtering, sorting, and inventory. [geometry.js](../../geometry.js) defines shapes, triangle conversions, tag normalization, color families, and saved tile validation.

Entry points: `openTileDialog`, `saveTile`, `updateTileShape`, `syncTriangleDimensions`, `removeTileFromLibrary`, `renderLibrary`, `filteredLibraryTiles`, `renderInventory`, `tileSwatch`, `groutTarget`, and `changeTileSeam` in `editor.js`. `normalizeTileTags`, `tileTagKey`, `colorFamilies`, `triangleHeight`, `triangleHeightFromAngle`, and `triangleApexAngle` in `geometry.js`.

## Preserve these behaviors

### Invariants

- Keep the stable tile type ID when editing. Pieces reference the type through `tileId`, and `readProject` rejects a piece whose type is missing. Validate shape and size changes against the board and other pieces, because `readProject` rejects pieces that no longer fit. Cut pieces retain their saved outlines and continue to use the linked type's color and name, because a split piece keeps its original `tileId`.
- Give a cloned tile type its own new ID, because `readProject` rejects duplicate type IDs. It counts toward the library limit (`MAX_TYPES`).
- The UI action **Remove from library** (`removeTileFromLibrary`, i18n key `removeTileType`) archives a type and never hard-deletes one that pieces use. Archiving removes the type from the active library while keeping placed pieces and their type definition in the project. It sets `archived: true` on the type and commits. `useProject` in `editor.js` then drops every archived type that no piece references, so an unused type leaves the project and the saved file at once, while a type with placed pieces stays in the project as archived, because `readProject` rejects pieces whose `tileId` has no type. An archived type also leaves the project when its last piece is removed, and undo restores a dropped type. Do not add a path that deletes a type that pieces use. The code and these guides say "archive" for what the UI calls "Remove from library".
- Keep circular tile width and height equal, because `readProject` rejects other circles. A triangle stores base width and height. Old projects may still contain the `equilateral` shape, so keep reading it.
- Diamonds use two tip-to-tip dimensions. Ovals and leaves use their full width and height. These are the saved dimensions of the `diamond`, `oval`, and `leaf` shapes, so changing their meaning would change how saved files render.

### Current design

- Cloning pre-fills the tile dialog with an editable copy name, shape, dimensions, color, and tags. Saving creates a new active tile type. Existing pieces retain their original type.
- The dialog derives either triangle height or apex angle from the other.
- The leaf tapers to two tips on its longer axis, with horizontal tips when the dimensions are equal. Use the shared tile renderer for library and inventory swatches so they show the actual proportions.
- Count placed pieces in inventory even if their type is archived, and show how many pieces of each type are cut.
- The mosaic inventory counts pieces on the main board. Show the number of worktable pieces separately in the editor's status bar.
- Show the active drawing tile's swatch and name at the start of the editor's status bar (`renderActiveTileStatus`), hidden when the library has no active type. Hover or keyboard focus opens a tooltip with its shape, size, apex angle for triangles, color and color groups, tags, effective grout marked as project default or custom, and its piece counts on the mosaic and worktable. Escape closes the tooltip before any other Escape action.
- Show the current mosaic count next to the inventory icon. Give the disclosure a localized accessible name and keep its per-type breakdown in the panel.
- Build library filters from active types. A color can belong to multiple families. Tag filtering requires all selected tags and uses normalized keys while retaining their display labels. Name sorting uses the active locale. The browser stores the selected sort order separately from the project.
- In the compact list, show a swatch, name, tag pills, and dimensions at the right end of each row. Use a shared swatch scale across the library and enlarge exceptionally small silhouettes to keep them legible. Show the active drawing tile's larger preview, full dimensions, tags, and library actions below the list, including when filters hide its row. Keep the expanded grid’s actions on the cards. Below the library, set the grout for new pieces of the active type or for the single placed piece currently selected. The larger preview uses the effective grout as its edge stroke. The reset action restores the project defaults for the current target.

## Check changes

### Always

- Open `tests/fixtures/current-format.mosaic.json`. Check that the library lists the six active types with correct swatches, that the archived type is not listed, and that its pieces still render and appear in the inventory.
- Add a tile type, draw with it, and undo.
- Use **Remove from library** on a type with pieces and on an unused type. Check the feedback message, that placed pieces stay, and that undo restores the type.

### When relevant

- When changing the triangle controls: add and edit a triangle using both height and apex angle. Verify that an edit which makes existing pieces invalid leaves the old type intact.
- When changing cloning: clone a tile already in use. Verify the prefilled values, saving with a new ID, cancellation, and undo. Check the clone button in the compact details and expanded grid.
- When changing shapes or swatches: create a diamond, an oval, and leaves in both horizontal and vertical proportions. Check their swatches and reopen their dimensions in the edit dialog.
- When changing archiving or inventory: archive an in-use type and verify counts, rendering, and reopening.
- When changing filters or library layout: test combined filters and compact and expanded library views.
- When changing swatch scale or library rows: compare swatches for different sizes, filter the list, and verify that their scale and the selected details remain consistent. Test long names, tags, and dimensions at narrow widths.
- When changing saved tile fields: open `tests/fixtures/older-format.mosaic.json`, which has an `equilateral` triangle and no tags.
