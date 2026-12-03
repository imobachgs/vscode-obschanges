import type { Node, Tree } from "web-tree-sitter";

export interface Span {
  start: number;
  end: number;
}

export interface Entry extends Span {
  /** Outline label: `<datetime text> — <author name>`. */
  label: string;
  /** The `datetime` node of the entry's header, if any. */
  datetime?: Span;
}

export interface Reference extends Span {
  text: string;
}

const child = (node: Node, type: string): Node | undefined =>
  node.namedChildren.find((c) => c.type === type);

/** One entry per `change` node, in file order. */
export function findEntries(tree: Tree, text: string): Entry[] {
  return tree.rootNode.namedChildren
    .filter((n) => n.type === "change")
    .map((change) => {
      const header = child(change, "header");
      const datetime = header && child(header, "datetime");
      const author = header && child(header, "author");
      const name = author && child(author, "name");
      const when = datetime ? text.slice(datetime.startIndex, datetime.endIndex) : "";
      const who = name ? text.slice(name.startIndex, name.endIndex) : "";
      return {
        start: change.startIndex,
        end: change.endIndex,
        label: when && who ? `${when} — ${who}` : when || who || "(incomplete entry)",
        datetime: datetime ? { start: datetime.startIndex, end: datetime.endIndex } : undefined,
      };
    });
}

/** The entry containing `index`, if any (the end of the document belongs to the last entry). */
export function entryAt(entries: Entry[], index: number, textLength: number): Entry | undefined {
  return entries.find((e) => (index >= e.start && index < e.end) || (index === e.end && e.end === textLength));
}

/** Start of the next entry strictly after `index`. */
export function nextEntryStart(entries: Entry[], index: number): number | undefined {
  return entries.find((e) => e.start > index)?.start;
}

/** Start of the entry containing `index` if the cursor is past it, else of the previous entry. */
export function previousEntryStart(entries: Entry[], index: number): number | undefined {
  return [...entries].reverse().find((e) => e.start < index)?.start;
}

export function findReferences(tree: Tree, text: string): Reference[] {
  return tree.rootNode
    .descendantsOfType("reference")
    .map((n) => ({ start: n.startIndex, end: n.endIndex, text: text.slice(n.startIndex, n.endIndex) }));
}

/** The reference containing `index` (its end counts, as a cursor sits between characters). */
export function referenceAt(references: Reference[], index: number): Reference | undefined {
  return references.find((r) => index >= r.start && index <= r.end);
}
