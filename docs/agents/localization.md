# Localization

[i18n.js](../../i18n.js) owns Finnish and English strings, locale formatting, and persistence of the language preference. Both [index.html](../../index.html) and [viewer.html](../../viewer.html) use it.

Entry points: `MosaicI18n.text`, `MosaicI18n.choose`, and `MosaicI18n.initialize` in `i18n.js`. The language selector handler and `renderAll` in `editor.js`. `renderLabels` in `viewer.js`.

## Preserve these behaviors

### Invariants

- Add both Finnish and English for each new key, so no label is missing in either language. `tests/i18n-messages.test.cjs` enforces this. Use `data-text`, `data-title`, `data-aria-label`, and `data-placeholder` for static markup, and `MosaicI18n.text` (aliased as `t` in `editor.js` and `I18n.text` in `viewer.js`) for dynamic labels and feedback.
- Keep numeric project data in numeric form and preserve user-supplied names and tags when switching languages, so switching language never changes saved data.
- Keep the Finnish default and the saved language preference separate from project files.

### Current design

- Use the locale helpers for displayed dimensions, counts, percentages, and sorting.
- Rerender affected dynamic labels on language change. Preserve the active project, view, and selection.

## Check changes

### Always

- Run `node tests/i18n-messages.test.cjs` to check both languages, placeholders, and literal keys. Keys built at runtime, such as `t(tool + 'Hint')`, are not checked, so search for the key's suffix before removing a message that looks unused.
- Switch between both languages while the affected tool, dialog, or error is active. Verify visible labels and accessible names.

### When relevant

- When changing language switching or persistence: reload to check that the language persists. Confirm that the current project and user-entered labels survive the language switch.
