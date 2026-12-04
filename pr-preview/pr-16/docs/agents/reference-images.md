# Reference images

The editor import and controls live in [editor.js](../../editor.js). [geometry.js](../../geometry.js) validates imported reference records and defines image limits. [board-renderer.js](../../board-renderer.js) shares the image positioning logic with the viewer.

Entry points: `importReferences`, `readReferenceFile`, `bindReferences`, `renderReferences`, `renderReferenceControls`, `editReference`, and `fittedReference` in `editor.js`. `readReferences`, `referenceWidthLimit`, `validReferenceDimensions`, and `validReferenceSource` in `geometry.js`. `paintReference` in `board-renderer.js`.

## Preserve these behaviors

### Invariants

- Validate PNG and JPEG using file signatures and decoded dimensions during image import. Keep per-image, total payload, and image count limits consistent with project validation in `readReferences`, so the editor never accepts an image that the reader rejects when the file is reopened.
- Store self-contained image data URLs in the project, so the `.mosaic.json` file opens without separate image files. `x` and `y` represent the image center, `width` is in millimetres, and `pixelWidth` and `pixelHeight` determine its aspect ratio.
- Preserve visibility, opacity, scale, and position through save and reload.
- Keep asynchronous imports tied to the project generation that started them so opening or creating a project during an image read cannot attach images to the wrong project.
- Treat slider input and dragging as previews until the edit is committed, so each completed edit is one undo step.

### Current design

- Start image import from the left toolbar and show the selected image's controls in the right-side reference panel.
- Render references inside the board clip below the grid and tiles.

## Check changes

### Always

- Import a PNG or JPEG. Move, resize, hide, and undo an image edit.
- Save and reopen a project with an image in both the editor and viewer. The fixtures in `tests/fixtures` contain no images, so use a small image of your own.

### When relevant

- When changing import validation: reject an invalid file.
- When changing image storage: also exercise a project large enough to use IndexedDB.
