# Design

## Context

VS Code has no built-in tree-sitter support; highlighting is normally TextMate-based. The
editor-behavior spec requires parsing with the `obschanges` grammar, so the extension must run
tree-sitter itself. The Neovim and Emacs implementations are the behavioral references (the nvim
plugin's openspec specs map one-to-one onto the capabilities here). See proposal.md for motivation.

The grammar's plain text is not in the tree; `change` nodes span separator through continuation
lines; `reference` has several alternations (number, `KEY-n`, `owner/repo#n`, CVE).

## Goals / Non-Goals

**Goals:**
- One parse per document version, shared by highlighting, links, outline, and commands.
- Works in VS Code and VSCodium (Node extension host, no native modules, no network at runtime).
- Reference resolution and datetime formatting are pure functions, unit-testable without the editor.

**Non-Goals:**
- Function-valued reference mappings (allowed divergence); templates plus built-in `gh`/`CVE` rules
  only.
- Folding, Language Server, browser/web extension host support.
- Editing aids beyond the spec (completion, diagnostics, snippets).

## Decisions

1. **Parse with `web-tree-sitter` + a WASM build of the grammar.** WASM needs no native rebuild per
   platform/Electron version, which matters for VSCodium. The grammar is built with `tree-sitter
   build --wasm` from a pinned `tree-sitter-obschanges` revision and committed/packaged as
   `parsers/tree-sitter-obschanges.wasm`. Parses are incremental via `tree.edit()` on document
   change events; if that proves fragile, reparse fully (files are small).
   *Alternative: TextMate grammar + regexes.* Simple and works everywhere, but duplicates grammar
   logic, diverges from the spec's "parse with the grammar", and gives no tree for outline/datetime.
   Rejected.

2. **Highlighting through a `DocumentSemanticTokensProvider`** driven by a bundled copy of the
   grammar's `highlights.scm`, with a small capture→token mapping. Captures map to standard semantic
   token types (`@punctuation.delimiter`→`operator`, `@constant`→`variable`+`readonly`,
   `@number`→`number`, `@string.special` (name)→`function`, email→`comment`/documentation modifier,
   bullet→`keyword`, reference→`string` with a `semanticTokenScopes` mapping to
   `markup.underline.link`). Plain text yields no tokens. Custom token types are avoided so themes
   work unchanged.
   *Alternative: decorations.* Not theme-aware, flicker on edit. Rejected.
   Reference highlighting off (`obschanges.highlightReferences: false`) drops reference tokens and
   links.

3. **References via `DocumentLinkProvider` and `HoverProvider`.** The provider walks `reference`
   nodes, resolves each with a pure `resolveReference(text, userMap)` (user map first, then
   defaults; `gh` and `CVE` as built-in rules; `{id}` template substitution), and returns links only
   when it resolves. Hover shows the URL. Links are recomputed on each request, so edits and setting
   changes need no cache invalidation beyond the parse tree. The follow command finds the reference
   node at the cursor and calls `env.openExternal`; otherwise `showInformationMessage`. Setting:
   `obschanges.references` (object, prefix → template). Non-string values are skipped with one
   warning per session.

4. **Datetime update with a single `TextEditor.edit`** replacing exactly the `datetime` node range
   of the `change` containing the cursor (found by node range, not by line). A pure
   `formatDatetime(date)` builds the string from `getUTC*` fields with fixed English name arrays and
   `padStart` for the day — never `toLocale*`. VS Code's edit mechanism keeps the cursor relative to
   unchanged text and creates one undo step. No `keybindings` contribution.

5. **Navigation via `DocumentSymbolProvider`** (gives Outline, breadcrumbs, Go to Symbol) with one
   symbol per `change`, name `<datetime> — <author name>`. Commands `obschanges.nextEntry` /
   `obschanges.previousEntry` use the entry start positions (previous from mid-entry goes to the
   current entry's start, as in the reference implementations). No default keybindings, to avoid
   collisions.

6. **Project layout and tooling:** TypeScript, bundled with esbuild into one CJS file;
   `@vscode/test-electron` + mocha for integration tests; pure modules (`references`, `datetime`,
   `entries`) tested with plain mocha against the real WASM parser. Packaged with `vsce`, published
   to the VS Marketplace and Open VSX (VSCodium).

7. **Conformance tests** map to the spec's section 7 checklist one-to-one, using the test vectors
   verbatim.

## Risks / Trade-offs

- [WASM/`web-tree-sitter` ABI must match the grammar's tree-sitter version] → pin both, build the
  WASM in a scripted step, and fail CI if the parser fails to load.
- [Semantic tokens are disabled for some themes/users (`editor.semanticHighlighting.enabled`)] →
  ship `semanticTokenScopes` mappings and document it; default is enabled for extension-provided
  tokens in most themes.
- [Incremental reparse bugs] → fall back to full reparse; documents are small.
- [Custom-language semantic token ranges for large files] → files are rarely above a few MB; provide
  full-document tokens only.
- [No tree-sitter queries engine differences between nvim and web-tree-sitter] → the query only uses
  basic patterns and is covered by highlight tests.

## Open Questions

- Marketplace publisher id (the extension is named `vscode-obschanges`) to be decided at publish
  time; does not affect behavior.
