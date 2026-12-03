# OBS Changes for VS Code

Support for Open Build Service `*.changes` files in VS Code and VSCodium, built on the
[tree-sitter-obschanges](https://github.com/imobachgs/tree-sitter-obschanges) grammar.

It conforms to the
[editor-behavior](https://github.com/imobachgs/tree-sitter-obschanges/blob/main/docs/editor-behavior.md)
specification, version 1.0. The Neovim and Emacs counterparts are
[obschanges.nvim](https://github.com/imobachgs/obschanges.nvim) and
[obschanges-ts-mode](https://github.com/imobachgs/obschanges-ts-mode).

## Other extensions you may want

For the time being, these extensions by Ladislav Slezák offer features this one lacks, and you
probably want to install them too:

- [vscode-rpm-changes](https://github.com/lslezak/vscode-rpm-changes): inserts new changes entries
  (reading the author from `.oscrc`, Git or settings), and validates weekdays and the order of the
  dates, with quick fixes.
- [vscode-bug-id](https://github.com/lslezak/vscode-bug-id): shows bug details in a tooltip when
  hovering a bug identifier, in any kind of file.

## Features

- **Highlighting** of separators, dates, authors, e-mails, bullets and references. Item text is left
  unstyled. The styles come from standard semantic token types, so every color theme works. They
  need `editor.semanticHighlighting.enabled` to be `true` or `configuredByTheme` (the default).
- **Reference links**: `bsc#123`, `boo#7`, `jsc#PED-17039`, `gh#owner/repo#42` and `CVE-2024-12345`
  are links (Ctrl/Cmd+click) and show their URL on hover.
- **Set the datetime of an entry to now**, in the UTC format OBS tools expect.
- **Outline and navigation** between entries.

## Installation

From a `.vsix` file (see [Packaging](#packaging)):

- VS Code: run `code --install-extension vscode-obschanges-<version>.vsix`, or use *Extensions:
  Install from VSIX...* in the command palette.
- VSCodium: run `codium --install-extension vscode-obschanges-<version>.vsix`, or use the same
  command from the palette.

Files named `*.changes` use the "OBS Changes" language automatically.

## Commands

All of them are in the command palette under "OBS Changes" while editing a `.changes` file. None of
them has a default key binding.

| Command | ID | What it does |
|---------|----|--------------|
| Follow Reference at Cursor | `obschanges.followReference` | Opens the URL of the reference at the cursor, or says that there is none. |
| Set Entry Datetime to Now | `obschanges.updateDatetime` | Replaces the datetime of the entry at the cursor with the current UTC time, e.g. `Wed Dec  2 07:06:28 UTC 2026`. |
| Go to Next Entry | `obschanges.nextEntry` | Moves the cursor to the start of the next entry. |
| Go to Previous Entry | `obschanges.previousEntry` | Moves to the start of the current entry, or of the previous one if already there. |

The outline view, breadcrumbs and *Go to Symbol in Editor* (`Ctrl+Shift+O`) list the entries as
`<datetime> — <author name>`.

### Key bindings

Bind the commands you want in *Preferences: Open Keyboard Shortcuts (JSON)*. For example:

```json
[
  {
    "key": "ctrl+alt+d",
    "command": "obschanges.updateDatetime",
    "when": "editorLangId == obschanges"
  },
  {
    "key": "ctrl+alt+down",
    "command": "obschanges.nextEntry",
    "when": "editorLangId == obschanges"
  },
  {
    "key": "ctrl+alt+up",
    "command": "obschanges.previousEntry",
    "when": "editorLangId == obschanges"
  }
]
```

## Settings

| Setting | Default | Description |
|---------|---------|-------------|
| `obschanges.highlightReferences` | `true` | Highlight references and make them links. When `false`, references are neither styled nor links. |
| `obschanges.references` | `{}` | Maps reference prefixes to URL templates. Every `{id}` is replaced by the text after the `#` (the whole text for CVE identifiers). Your entries win over the defaults. Prefixes are case sensitive. |

The defaults are `bsc`, `boo`, `jsc`, `gh` and `CVE`. There are none for `bnc` and `fate`, since
their trackers are retired. To add them or any private tracker:

```json
{
  "obschanges.references": {
    "bnc": "https://bugzilla.novell.com/show_bug.cgi?id={id}",
    "abc": "https://tracker.example/{id}"
  }
}
```

Only URL templates are supported (settings are plain data), not functions. A value that is not a
string is ignored and reported once.

## Development

```sh
npm install
npm run parser            # builds parsers/tree-sitter-obschanges.wasm (needs tree-sitter CLI and
                          # emscripten, docker or podman)
npm run build             # type-checks and bundles dist/extension.js
npm test                  # unit tests, against the real grammar
npm run test:integration  # runs the tests inside a downloaded VS Code
```

### Packaging

`npm run package` builds and produces `vscode-obschanges-<version>.vsix`. Publishing to the VS Code
Marketplace and to Open VSX (for VSCodium) uses `vsce publish` and `ovsx publish`.

## License

MIT
