# Tasks

## 1. Project scaffolding and grammar

- [x] 1.1 Create the extension skeleton (`package.json` manifest with `obschanges` language for
      `*.changes`, `tsconfig`, esbuild bundling, mocha/`@vscode/test-electron` setup, LICENSE) and
      verify `npm run build` produces the bundle and `npm test` runs an empty suite
- [x] 1.2 Add a script that builds the pinned `tree-sitter-obschanges` revision to
      `parsers/tree-sitter-obschanges.wasm` and copies `highlights.scm`; verify a test loads the
      WASM with `web-tree-sitter` and parses a sample changes file without errors
- [x] 1.3 Implement the parser service (load once, parse and incrementally reparse per document,
      report load failure once and keep the editor usable) and verify tests for successful parse and
      for the simulated load-failure message
- [x] 1.4 Activate on the `obschanges` language, register the provider wiring, and verify via an
      integration test that opening `package.changes` yields language id `obschanges` and a
      non-`.changes` file is unaffected

## 2. Syntax highlighting

- [x] 2.1 Implement the semantic tokens provider with the capture→token mapping and
      `semanticTokenScopes` contribution; verify a test asserts the token type for every role in the
      spec's table and that item prose yields no tokens
- [x] 2.2 Add the `obschanges.highlightReferences` setting and verify a test shows no reference
      tokens or links when it is false

## 3. Reference links

- [x] 3.1 Implement `resolveReference` (defaults, `gh`/`CVE` rules, user templates, precedence, case
      sensitivity, invalid values → nothing + one warning) and verify unit tests cover every vector
      in spec section 3.5 including the user override and unknown prefix
- [x] 3.2 Add the `obschanges.references` setting and the `DocumentLinkProvider`/`HoverProvider`;
      verify integration tests that resolved references are links with the right target, unresolved
      ones are not, and that editing a reference or the setting updates the link
- [x] 3.3 Implement the `obschanges.followReference` command and verify tests for opening the URL on
      a reference and the message when the cursor is on plain text or an unresolved reference

## 4. Entry datetime

- [x] 4.1 Implement `formatDatetime` (UTC, English names, space-padded day, locale-independent) and
      verify unit tests for the three vectors, plus a run under a non-English locale/timezone
- [x] 4.2 Implement the `obschanges.updateDatetime` command (single edit of the cursor entry's
      datetime node only; no default key binding) and verify integration tests for the header
      example, only-the-cursor-entry, cursor position preserved, single undo, and the message with
      unchanged buffer outside an entry

## 5. Navigation

- [x] 5.1 Implement the `DocumentSymbolProvider` and verify a test that labels are `<datetime> —
      <author name>` in file order and selection reveals the entry start
- [x] 5.2 Implement `obschanges.nextEntry` / `obschanges.previousEntry` and verify tests for next,
      previous from mid-entry, previous from entry start, and boundaries (no move, no error)

## 6. Packaging and documentation

- [x] 6.1 Write the README (install for VS Code and VSCodium, settings, commands, how to bind the
      datetime command, conformance statement for editor-behavior 1.0, recommendation of
      `vscode-rpm-changes` and `vscode-bug-id`) and verify `readme` tests/links check passes,
      including a documented-keybinding example
- [x] 6.2 Add CI running build and tests, and `vsce package` producing a `.vsix`; verify installing
      the `.vsix` in VS Code/VSCodium opens a `.changes` file with highlighting, links, outline and
      both commands
- [x] 6.3 Run through spec section 7 conformance checklist against the packaged extension and verify
      every item has a passing automated test or a documented manual check

## Workflow follow-up

- Archive the change after review.
- Publish to the VS Marketplace and Open VSX.
