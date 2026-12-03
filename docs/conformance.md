# Conformance with editor-behavior 1.0

Checklist from section 7 of the
[editor-behavior](https://github.com/imobachgs/tree-sitter-obschanges/blob/main/docs/editor-behavior.md)
specification, with the test (or manual check) covering each item. Unit tests run with `npm test`
against the real grammar. Integration tests run with `npm run test:integration` inside VS Code, and
were also run against the unpacked contents of the built `.vsix`.

| # | Item | Automated tests | Manual check |
|---|------|-----------------|--------------|
| 1 | `.changes` files open with the `obschanges` grammar | `uses the obschanges language for package.changes`, `does not touch files that do not end in .changes` (integration); `loads the WASM grammar and parses a changes file without errors` (unit) | |
| 2 | Each highlight role, and no styling on plain text | `maps every role to a standard semantic token type`, `does not style item prose or continuation lines` (unit); `produces semantic tokens for a changes file with the standard legend` (integration) | |
| 3 | Every vector of section 3.5, including user override and an unknown prefix | `defaults (spec 3.5)` and `user mappings` (unit) | |
| 4 | A link opens on the native gesture; an unresolved reference is not a link | `makes resolved references links with the right target and leaves others alone` (integration) | Ctrl/Cmd+click on `bsc#12345` in a `.changes` file opens the bug in the browser. The click itself cannot be automated; VS Code opens the link target the extension provides. |
| 5 | Following from the cursor, and the message when not on a resolvable reference | `opens the URL when the cursor is on a reference`, `explains when the cursor is on plain text`, `explains when the reference has no mapping` (integration) | |
| 6 | Every vector of section 4, including the single-digit day, only the cursor entry changing, and the error outside an entry | `formatDatetime` (unit); `updates the header of the spec example and nothing else`, `changes only the entry at the cursor`, `shows a message and leaves the buffer unchanged outside an entry` (integration) | |
| 7 | Entry index labels and movement between entries | `labels entries` (unit); `lists entries labelled`, `moves to the next entry`, `moves to the start of the current entry`, `does not move or fail at the boundaries` (integration) | |
