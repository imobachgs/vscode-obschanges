# reference-links Specification

## Purpose

Lets users jump from bug, ticket and CVE references in changelog entries to the matching tracker
page, with configurable prefixes.

## Requirements

### Requirement: Reference syntax
A reference's prefix SHALL be the text before its first `#`, and its id the text after; for
`CVE-<year>-<number>` the prefix is `CVE` and the id is the whole text.

#### Scenario: Split
- **WHEN** the reference is `jsc#PED-17039`
- **THEN** the prefix is `jsc` and the id is `PED-17039`

### Requirement: Default mappings
Without configuration the extension SHALL resolve `bsc` to
`https://bugzilla.suse.com/show_bug.cgi?id={id}`, `boo` to
`https://bugzilla.opensuse.org/show_bug.cgi?id={id}`, `jsc` to `https://jira.suse.com/browse/{id}`,
`gh#<owner>/<repo>#<n>` to `https://github.com/<owner>/<repo>/issues/<n>`, and `CVE-<year>-<number>`
to `https://www.cve.org/CVERecord?id=CVE-<year>-<number>`. It SHALL NOT define defaults for `bnc` or
`fate`.

#### Scenario: Default vectors
- **WHEN** default configuration is in effect
- **THEN** `bsc#12345` → `https://bugzilla.suse.com/show_bug.cgi?id=12345`; `boo#7` →
  `https://bugzilla.opensuse.org/show_bug.cgi?id=7`; `jsc#PED-17039` →
  `https://jira.suse.com/browse/PED-17039`; `gh#agama-project/agama#42` →
  `https://github.com/agama-project/agama/issues/42`; `CVE-2024-12345` →
  `https://www.cve.org/CVERecord?id=CVE-2024-12345`

#### Scenario: No mapping
- **WHEN** default configuration is in effect and the reference is `abc#111` or `bnc#1`
- **THEN** it resolves to nothing

### Requirement: User template mappings
The extension SHALL accept a setting mapping case-sensitive prefixes to URL templates in which each
`{id}` is replaced by the id. User entries SHALL take precedence over defaults.

#### Scenario: New prefix
- **WHEN** the setting maps `abc` to `https://tracker.example/{id}`
- **THEN** `abc#111` resolves to `https://tracker.example/111`

#### Scenario: Override default
- **WHEN** the setting maps `bsc` to `https://mine.example/{id}`
- **THEN** `bsc#12345` resolves to `https://mine.example/12345`

#### Scenario: Case sensitivity
- **WHEN** the setting maps `abc` and the reference is `ABC#1`
- **THEN** it resolves to nothing

### Requirement: Invalid mappings do not break editing
A malformed user mapping SHALL resolve to nothing, be reported once, and not interrupt editing or
rendering. Function-valued mappings are not supported.

#### Scenario: Bad value
- **WHEN** a mapping value is not a string
- **THEN** that prefix resolves to nothing, one warning is shown, and other references still work

### Requirement: Resolved references are links
A reference that resolves SHALL be a link opened with the editor's native follow-link gesture in the
user's browser, and its URL SHALL be shown on hover. An unresolved reference SHALL keep its
highlighting but SHALL NOT be a link.

#### Scenario: Open link
- **WHEN** the user Ctrl/Cmd-clicks `bsc#12345`
- **THEN** `https://bugzilla.suse.com/show_bug.cgi?id=12345` opens in the browser

#### Scenario: Unresolved
- **WHEN** the document contains `abc#111` with no mapping
- **THEN** it is highlighted but is not a link

### Requirement: Links follow edits and settings
Links SHALL be recomputed when the text or the mapping setting changes.

#### Scenario: Edit reference
- **WHEN** `bsc#12345` is edited to `bsc#99`
- **THEN** its link target becomes `https://bugzilla.suse.com/show_bug.cgi?id=99`

### Requirement: Follow reference at cursor
A command SHALL open the resolved URL of the reference at the cursor, and have no required default
key binding conflict with core editor keys. If the cursor is not on a resolvable reference, it SHALL
show a clear message and do nothing else.

#### Scenario: On reference
- **WHEN** the cursor is inside `boo#7` and the command runs
- **THEN** `https://bugzilla.opensuse.org/show_bug.cgi?id=7` opens in the browser

#### Scenario: Not on reference
- **WHEN** the cursor is on plain text, or on `abc#111` with no mapping, and the command runs
- **THEN** a message says there is no reference with a known URL at the cursor
