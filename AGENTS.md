# Mosaic Planner

Mosaic Planner is an offline mosaic editor written in plain JavaScript, HTML, CSS, and SVG. Open `index.html` to edit projects or `viewer.html` to view them. The app runs directly from these files and can also be served by a static web server.

## Branch, review, and release workflow

1. Start every change request, including documentation updates, by creating a new branch from the latest `origin/main`.
2. After verifying the changes, commit them and push the branch to GitHub automatically as part of the task.
3. Open a pull request targeting `main` and include its GitHub link in the handoff to the requester. Write the description to follow `.github/pull_request_template.md`.
4. The requester approves the pull request and merges it into `main`. `.github/workflows/pages.yml` then publishes `main` to the root of the gh-pages branch, which GitHub Pages serves. While a pull request from this repository is open, `.github/workflows/preview.yml` publishes it as a preview at `https://jere-myyrylainen.github.io/mosaicplanner/pr-preview/pr-<number>/` and removes the preview when the pull request closes. Pull requests from forks get no preview. Previews share the production origin, so autosave and other saved settings are shared with the live app: open previews in a private window or a separate browser profile.

## Run and verify

- Run `BASE_REF=origin/main node tests/run-all.cjs` before every commit. It syntax-checks every root script and runs every `tests/*.test.cjs`. Fetch `origin/main` first so the version check compares against current `main`. GitHub Actions runs the same checks on each pull request. Do not open or hand off a pull request with a failing check.
- The suite enforces these rules:
  - `viewer-ios12-syntax`: scripts loaded by `viewer.html` avoid syntax and APIs missing from Safari on iOS 12. `node --check` alone accepts newer syntax.
  - `i18n-messages`: every message has Finnish and English text with the same placeholders, and every literal key in the pages and scripts exists.
  - `snapshot-immutability`: model operations leave deep-frozen project snapshots unchanged.
  - `cache-versions`: see the cache version rule under Working conventions.
  - `fixtures`: every project in `tests/fixtures/` opens with `readProject`, round-trips through JSON, and passes the placement checks. The older-format fixture gets the documented defaults.
  - `docs-references`: the code identifiers, file paths, and links named in this file and in `docs/agents/` exist. Fix a stale name in the guide when you rename code.
- When you change `geometry.js`, add or extend a Node test in `tests/` that covers the new or corrected behavior. Load the model with `require('../geometry.js')`. Add each new model operation that receives a project or pieces to `tests/snapshot-immutability.test.cjs`.
- For local HTTP testing, run `python3 -m http.server 8765 --bind 127.0.0.1` from the repository root and open `http://127.0.0.1:8765/`.
- Exercise changed behavior in the browser through the relevant editor or viewer controls. In each guide you touch, do every item under **Check changes** → **Always**, plus each item under **When relevant** whose condition matches your change. The fixtures in `tests/fixtures/` provide projects for these checks. If a browser check is unavailable, report what was verified and what remains unverified in the pull request.

## Working conventions

- Each guide lists **Invariants** and **Current design**. An invariant protects saved data, older files, undo and immutability, the iOS 12 viewer, or the shared reader, and changing one needs an explicit decision from the requester. Current design describes the interface and layout as they are now; change it when the request asks for it, update the guide in the same pull request, and replace the rule that the redesign supersedes instead of adding a new rule beside it.
- Read the relevant feature guides before changing their code. Update the corresponding guide when a change affects behavior, saved data, or a compatibility requirement.
- Keep the runtime dependency-free and preserve direct opening of the editor and its local file workflow. Tests and checks use only Node built-in modules, so do not add a `package.json` or npm dependencies. `.nvmrc` pins the Node major version that GitHub Actions uses. Change it there instead of in the workflow. Reuse the plain scripts and existing SVG layers.
- Keep reusable geometry and project validation in `geometry.js` and shared SVG rendering in `board-renderer.js`. Keep editor interactions in `editor.js`. Scripts loaded by `viewer.html`, including shared scripts, target Safari on iOS 12.
- Use millimetres for project dimensions and coordinates, degrees for tile rotation, and CSS pixels for pointer tolerances. Convert coordinates at the editor boundary.
- `index.html` and `viewer.html` load every local script and stylesheet with a `?v=N` cache version so browsers fetch new copies after GitHub Pages publishes a change. When you change a loaded file, increase its version by one in every page that loads it. A file loaded by both pages uses the same version in both. Add `?v=1` to a newly loaded file. `tests/cache-versions.test.cjs` enforces this when `BASE_REF` is set.
- Commit each completed editor action through `commit(next)`. `commit` ignores a `next` that is the current `project` object, so an in-place change followed by `commit(project)` is lost from undo without an error. Create new snapshots and copy modified collections or objects so undo, redo, and autosave see consistent project state.
- Supply Finnish and English for new interface text, including accessible names and feedback. Keep user-supplied names and tags independent of the interface language.

## Feature guides

| Area | Guide |
| --- | --- |
| Guide grid, custom guides, and snapping | [Guides and snapping](docs/agents/guides.md) |
| Board shapes, SVG layers, and grout | [Board and grout](docs/agents/board-and-grout.md) |
| Drawing, filling, selection, movement, and erasing | [Tile placement and editing](docs/agents/tile-placement.md) |
| Tile types, filters, and inventory | [Tile library](docs/agents/tile-library.md) |
| Image import, positioning, and rendering | [Reference images](docs/agents/reference-images.md) |
| Project format, import, export, and autosave | [Project files and storage](docs/agents/project-files.md) |
| Read-only rendering, file opening, and zoom | [Viewer](docs/agents/viewer.md) |
| Language selection, labels, and formatting | [Localization](docs/agents/localization.md) |
