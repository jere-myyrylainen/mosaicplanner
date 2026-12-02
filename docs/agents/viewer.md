# Read-only viewer

[viewer.html](../../viewer.html), [viewer.js](../../viewer.js), and [viewer.css](../../viewer.css) provide the read-only entry point. The viewer shares project decoding, localization, and SVG rendering with the editor.

Entry points: `showProject`, `readFile`, `setZoom`, and `renderStatus` in `viewer.js`. `readProject` in `geometry.js`. `renderBoard`, `renderGrout`, `renderWorktable`, and `pieceShape` in `board-renderer.js`.

## Preserve these behaviors

### Invariants

- Keep all scripts loaded by the viewer compatible with Safari on iOS 12, including `geometry.js`, `i18n.js`, and `board-renderer.js`. Keep the `FileReader` file path and SVG `xlink:href` for reference images. Safari on iOS 12 lacks newer syntax and APIs, and `node --check` does not catch them.
- Support local selection of a saved project and relative same-origin HTTP or HTTPS URLs passed as `?project=`. Use the shared project reader on both paths, so the viewer accepts and rejects the same files as the editor, and let the latest load win if requests overlap.
- Validate both surfaces when opening a project with a worktable, because the shared reader checks every piece against its surface.

### Current design

- Render saved board, tile, grout, and visibility state with the shared renderer. Keep zoom controls, scroll-to-pan, and Fit to view usable on narrow touch screens.
- Render cut pieces and their grout from the saved local outlines using the shared renderer.
- Draw and count the pieces on the mosaic board in the viewer.

## Check changes

### Always

- Run `node tests/viewer-ios12-syntax.test.cjs`. It rejects known iOS 12 incompatibilities but does not replace a device test.
- Open `tests/fixtures/current-format.mosaic.json` and `tests/fixtures/older-format.mosaic.json` in the viewer and compare the visible layers with the editor.
- Record the actual browser used for testing, especially when an iOS 12 device is unavailable.

### When relevant

- When changing rendering or file opening: open a saved file with grout, a reference image, and custom guides. Compare visible layers with the editor and try an invalid file and a same-origin project link.
- When changing zoom, fit, or layout: check zoom and fit in a narrow viewport.
