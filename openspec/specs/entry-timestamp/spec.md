# entry-timestamp Specification

## Purpose

Lets users refresh the datetime of a changelog entry to the current UTC time in the exact format OBS
tooling expects.

## Requirements

### Requirement: Update-datetime command without default key
The extension SHALL provide a command that sets the datetime of the entry containing the cursor to
the current time, and SHALL NOT bind it to a key by default.

#### Scenario: Unbound
- **WHEN** the extension's keybinding contributions are inspected
- **THEN** the command has no default key binding

### Requirement: Datetime format
The new datetime SHALL be `<dow> <month> <day> <HH:MM:SS> UTC <year>` using abbreviated English day
and month names, the day space-padded to two characters, and the time in UTC, independent of the
user's locale and timezone.

#### Scenario: Format vectors
- **WHEN** the current instant is 2026-12-02 07:06:28 UTC
- **THEN** the text is `Wed Dec  2 07:06:28 UTC 2026`

#### Scenario: Two-digit day
- **WHEN** the current instant is 2026-12-15 07:06:28 UTC
- **THEN** the text is `Tue Dec 15 07:06:28 UTC 2026`

#### Scenario: Year boundary
- **WHEN** the current instant is 2027-01-05 07:06:28 UTC
- **THEN** the text is `Tue Jan  5 07:06:28 UTC 2027`

#### Scenario: Locale and timezone
- **WHEN** the system locale is not English and the timezone is not UTC
- **THEN** the text is still produced in English and UTC

### Requirement: Only the datetime is replaced
The command SHALL replace only the text of the entry's datetime, leaving the author, the rest of the
header and the rest of the document unchanged, and SHALL affect only the entry containing the
cursor.

#### Scenario: Header update
- **WHEN** the cursor is in the entry headed `Tue Dec  1 10:00:00 UTC 2026 - John Roe
  <john@example.com>` at 2026-12-02 07:06:28 UTC
- **THEN** the header becomes `Wed Dec  2 07:06:28 UTC 2026 - John Roe <john@example.com>` and
  nothing else changes

#### Scenario: Other entries untouched
- **WHEN** the document has several entries and the cursor is in the second
- **THEN** only the second entry's datetime changes

### Requirement: Cursor and undo
The cursor SHALL keep its position relative to the surrounding text, and the update SHOULD be a
single undoable edit.

#### Scenario: Cursor in body
- **WHEN** the cursor is in an item and the command runs
- **THEN** the cursor stays on the same text of that item

#### Scenario: Undo
- **WHEN** the command ran and the user undoes once
- **THEN** the original datetime is restored

### Requirement: Error outside an entry
If the cursor is not inside an entry, or the entry has no datetime, the command SHALL show a clear
message and leave the document unchanged.

#### Scenario: Cursor before first entry
- **WHEN** the cursor is on a line before the first separator and the command runs
- **THEN** a message is shown and the document is unchanged
