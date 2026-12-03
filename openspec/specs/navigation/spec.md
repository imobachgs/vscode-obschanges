# navigation Specification

## Purpose

Lets users browse and move between entries of long changes files quickly, using VS Code's native
outline and commands.

## Requirements

### Requirement: Entry outline
The extension SHALL provide a document outline listing each entry in file order, labelled `<datetime
text> — <author name>`.

#### Scenario: Labels
- **WHEN** a document has an entry headed `Wed Dec  2 07:06:28 UTC 2026 - Jane Doe
  <jane@example.com>`
- **THEN** the outline has the item `Wed Dec  2 07:06:28 UTC 2026 — Jane Doe`

#### Scenario: Order and selection
- **WHEN** a document has several entries
- **THEN** the outline lists them in file order, and selecting an item moves the cursor to the start
  of that entry

### Requirement: Move between entries
The extension SHALL provide next-entry and previous-entry commands that move the cursor to the start
of the adjacent entry.

#### Scenario: Next
- **WHEN** the cursor is inside entry 1 of 3 and next-entry runs
- **THEN** the cursor moves to the start of entry 2

#### Scenario: Previous from body
- **WHEN** the cursor is inside entry 2 and previous-entry runs
- **THEN** the cursor moves to the start of entry 2; running it again moves to the start of entry 1

#### Scenario: Edges
- **WHEN** there is no next (or previous) entry
- **THEN** the cursor does not move and no error is raised
