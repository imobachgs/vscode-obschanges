# language-support Specification

## Purpose

Makes VS Code and VSCodium recognise OBS changes files and parse them with the shared `obschanges`
grammar, so every other capability works on the same syntax tree.

## Requirements

### Requirement: Changes files use the obschanges language
The extension SHALL register an `obschanges` language for files whose names end in `.changes`, and
SHALL parse those files with the `obschanges` tree-sitter grammar.

#### Scenario: File association
- **WHEN** a file named `package.changes` is opened
- **THEN** its language mode is `obschanges`

#### Scenario: Other files unaffected
- **WHEN** a file not ending in `.changes` is opened
- **THEN** the extension does not change its language mode or provide any feature for it

### Requirement: Parsing failure is non-fatal
If the grammar cannot be loaded, the extension SHALL report the failure once and leave the document
editable.

#### Scenario: Grammar unavailable
- **WHEN** the grammar fails to load
- **THEN** one error message is shown, and the editor keeps working without highlighting, links, or
  outline

### Requirement: Conformance statement
The extension README SHALL state that it conforms to editor-behavior version 1.0.

#### Scenario: README states version
- **WHEN** the README is read
- **THEN** it names editor-behavior version 1.0 and links to the specification

### Requirement: Alternative extensions
The extension README SHALL recommend, for the time being, the
[`vscode-rpm-changes`](https://github.com/lslezak/vscode-rpm-changes) and
[`vscode-bug-id`](https://github.com/lslezak/vscode-bug-id) extensions, which offer features this
extension lacks: new entry generation and date validation, and bug detail tooltips, respectively.

#### Scenario: README recommends alternatives
- **WHEN** the README is read
- **THEN** it links to `vscode-rpm-changes` and `vscode-bug-id` and summarizes the additional
  features they provide
