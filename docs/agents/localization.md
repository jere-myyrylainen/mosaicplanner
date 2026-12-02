# Localization

[i18n.js](../../i18n.js) owns Finnish and English strings, locale formatting, and persistence of the language preference. Both [index.html](../../index.html) and [viewer.html](../../viewer.html) use it.

## Preserve these behaviors

- Add both Finnish and English for each new key. Use `data-text`, `data-title`, `data-aria-label`, and `data-placeholder` for static markup, and `MosaicI18n.text` (aliased as `t` in `editor.js` and `I18n.text` in `viewer.js`) for dynamic labels and feedback.
- Use the locale helpers for displayed dimensions, counts, percentages, and sorting. Keep numeric project data in numeric form and preserve user-supplied names and tags when switching languages.
- Rerender affected dynamic labels on language change. Preserve the active project, view, and selection. Keep the Finnish default and the saved preference separate from project files.

## Check changes

- Run `node tests/i18n-messages.test.cjs` to check both languages, placeholders, and literal keys. Keys built at runtime, such as `t(tool + 'Hint')`, are not checked, so search for the key's suffix before removing a message that looks unused.
- Switch between both languages while the affected tool, dialog, or error is active. Verify visible labels and accessible names.
- Reload to check that the language persists. Confirm that the current project and user-entered labels survive the language switch.
