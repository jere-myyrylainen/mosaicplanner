# Mosaic Planner rules

These rules come from `AGENTS.md`, which stays the source of truth. If the two differ, follow `AGENTS.md`.

## Workflow
- Branch every change, including docs, from the latest `origin/main`.
- After verifying, commit, push and open a pull request targeting `main`, and include the PR link in the handoff. Write the PR description to follow `.github/pull_request_template.md` (Summary, Changes, Verification, Not verified). The requester approves and merges it, and the Pages workflow publishes `main`. Each pull request from this repository also gets a preview under `pr-preview/pr-<number>/` on the Pages site; previews share autosave with the live app, so open them in a private window or a separate browser profile.

## Before changing code
- Read the feature guide(s) in `docs/agents/` for the area you are touching (see the table in `AGENTS.md`). Update the guide when a change affects behaviour, saved data or compatibility.
- Each guide separates **Invariants** from **Current design**. Invariants protect saved data, older files, undo and immutability, the iOS 12 viewer, and the shared reader. Don't change one without an explicit decision from the requester. Current design may change when the request asks for it. Update the guide in the same PR, replacing the superseded rule rather than adding one beside it.
- When you rename code, fix any stale name in `AGENTS.md` and `docs/agents/`. The `docs-references` test enforces this.

## Code conventions
- Keep the runtime dependency-free plain JS/HTML/CSS/SVG, and keep `index.html` working when opened directly from disk. Tests use only Node built-ins, so don't add a `package.json` or npm dependencies.
- When you change a file loaded by `index.html` or `viewer.html`, increase its `?v=N` cache version by one in every page that loads it, using the same version in both pages. Give a newly loaded file `?v=1`.
- Keep reusable geometry and project validation in `geometry.js`, shared SVG rendering in `board-renderer.js`, and editor interactions in `editor.js`.
- Scripts loaded by `viewer.html`, shared ones included, must run on Safari for iOS 12, so don't use newer syntax or APIs there.
- Use millimetres for project dimensions and coordinates, degrees for tile rotation, and CSS pixels for pointer tolerances. Convert at the editor boundary.
- Commit each completed editor action through `commit(next)` with new snapshots, copying any modified collections or objects. `commit(project)` after an in-place change is silently dropped from undo.
- Provide Finnish and English for all new interface text, including accessible names and feedback. Keep user-supplied names and tags independent of the interface language.

## Verification
- Before every commit, fetch `origin/main` and run `BASE_REF=origin/main node tests/run-all.cjs`. It syntax-checks every root script and runs every `tests/*.test.cjs`, covering iOS 12 syntax, i18n messages, snapshot immutability, cache versions, fixtures and docs references. CI runs the same checks, so never open or hand off a PR while any of them fail.
- When `geometry.js` changes, add or extend a Node test in `tests/`. Add each new model operation that takes a project or pieces to `tests/snapshot-immutability.test.cjs`.
- Exercise changed behaviour in the browser via `python3 -m http.server 8765 --bind 127.0.0.1` and `http://127.0.0.1:8765/`. In every guide you touch, do each item under **Check changes** → **Always**, plus each **When relevant** item whose condition matches the change. Projects in `tests/fixtures/` can be used for these checks. If no browser check is possible, say what was verified and what wasn't in the PR's "Not verified" section.
