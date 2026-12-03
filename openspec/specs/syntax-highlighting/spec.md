# syntax-highlighting Specification

## Purpose

Gives each structural element of a changes file a distinct, theme-friendly style so entries are easy
to scan, while leaving prose untouched.

## Requirements

### Requirement: Highlight roles
The extension SHALL style each node with the role below, mapped to standard editor highlight
categories: `separator` and the `-` in `header` as delimiter; `dow`, `month`, `tz` as constant;
`dom`, `time`, `year` as number; `name` inside `author` as name/function; `email` as secondary text
or documentation; `bullet` as keyword; `reference` as link.

#### Scenario: Header parts
- **WHEN** a document contains `Wed Dec  2 07:06:28 UTC 2026 - Jane Doe <jane@example.com>`
- **THEN** `Wed`, `Dec`, `UTC` are constants; `2`, `07:06:28`, `2026` are numbers; the `-` is a
  delimiter; `Jane Doe` is a name; `<jane@example.com>` is secondary text

#### Scenario: Separator, bullet and reference
- **WHEN** a document contains a `-----` separator line and an item `- Fix bsc#12345`
- **THEN** the separator is a delimiter, the `- ` is a keyword and `bsc#12345` is styled as a link

### Requirement: Plain text is not styled
The extension SHALL NOT apply any highlight to text that is not one of the listed nodes.

#### Scenario: Item prose
- **WHEN** an item is `- Update to version 1.2`
- **THEN** only the bullet is styled; `Update to version 1.2` has no style

### Requirement: Styles follow the theme
Highlight styles SHALL derive from standard token categories so any color theme styles them without
extension-specific theme rules.

#### Scenario: Theme switch
- **WHEN** the user switches color themes
- **THEN** highlights change with the theme

### Requirement: Reference highlighting can be disabled
A user setting SHALL turn off reference highlighting; when off, references are also not links.

#### Scenario: Highlighting off
- **WHEN** reference highlighting is disabled and a document contains `bsc#12345`
- **THEN** the reference is neither styled nor a link
