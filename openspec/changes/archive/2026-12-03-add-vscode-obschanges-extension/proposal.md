# Proposal

## Why

OBS `*.changes` files have editor support in Emacs (`obschanges-ts-mode`) and Neovim
(`obschanges.nvim`), but not in VS Code or VSCodium. A shared editor-behavior specification (version
1.0, in the `tree-sitter-obschanges` repository) now defines what every plugin must do, so a VS Code
extension can be built to a fixed target.

Prior art: [`vscode-rpm-changes`](https://github.com/lslezak/vscode-rpm-changes) already provides
support for this kind of changes file in VS Code. This extension does not borrow any feature from it
(yet); it is built from the shared editor-behavior specification and the tree-sitter grammar, like
the Emacs and Neovim plugins. Since it (new entry generation, date validation) and
[`vscode-bug-id`](https://github.com/lslezak/vscode-bug-id) (bug detail tooltips) currently offer
features this extension lacks, the README recommends both.

## What Changes

- Add a VS Code / VSCodium extension, `vscode-obschanges`, that conforms to editor-behavior 1.0 and
  states that version in its README.
- Associate `*.changes` files with an `obschanges` language and parse them with the `obschanges`
  tree-sitter grammar.
- Highlight entry nodes (separator, datetime parts, author, bullet, references) with theme-friendly
  styles; leave plain text unstyled.
- Turn references (`bsc#123`, `gh#o/r#4`, `CVE-2024-1`, user-defined prefixes) into clickable links
  with hover URLs, plus a "follow reference at cursor" command.
- Add a "set entry datetime to now" command (no default key binding) that writes the UTC,
  locale-independent datetime format.
- Provide an entry outline (`<datetime> — <author name>`) and previous/next entry commands.
- Ship automated tests covering the conformance checklist (section 7 of the spec).
- Out of scope: function-valued reference mappings (allowed divergence), folding, a Language Server,
  web-only (browser) extension hosts.

## Capabilities

### New Capabilities
- `language-support`: Association of `*.changes` files with the `obschanges` language and grammar,
  and the declared conformance version.
- `syntax-highlighting`: Per-node highlight roles for changes files, with plain text unstyled.
- `reference-links`: Reference resolution (defaults, user template mappings), links, hover, and the
  follow-at-cursor command.
- `entry-timestamp`: Command that updates the datetime of the entry at the cursor.
- `navigation`: Entry outline and previous/next entry movement.

### Modified Capabilities
<!-- None: the project has no existing specs. -->

## Impact

- New extension project in this repository: `package.json` manifest, TypeScript sources, compiled
  grammar WASM, tests, README.
- Runtime dependency: `web-tree-sitter`. Build-time: `tree-sitter-cli` (to build the grammar to
  WASM), `esbuild`, `@vscode/test-electron`, `@vscode/vsce`/`ovsx` for packaging.
- Depends on the `tree-sitter-obschanges` grammar (pinned revision) and its
  `queries/highlights.scm`.
