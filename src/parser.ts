import * as path from "node:path";
import { Edit, Language, Parser, Query, type Tree } from "web-tree-sitter";

/** A text change expressed in UTF-16 offsets of the document before the change. */
export interface TextEdit {
  startIndex: number;
  oldEndIndex: number;
  newText: string;
}

interface Entry {
  version: number;
  text: string;
  tree: Tree;
}

function pointAt(text: string, index: number): { row: number; column: number } {
  let row = 0;
  let lineStart = 0;
  for (let i = text.indexOf("\n"); i !== -1 && i < index; i = text.indexOf("\n", i + 1)) {
    row++;
    lineStart = i + 1;
  }
  return { row, column: index - lineStart };
}

/**
 * Owns the tree-sitter parser and the syntax tree of every open document, so that
 * highlighting, links, outline and commands share one parse per document version.
 */
export class ParserService {
  private readonly entries = new Map<string, Entry>();

  private constructor(
    private readonly parser: Parser,
    readonly highlights: Query,
  ) {}

  /**
   * Loads the runtime and the grammar from `parsersDir` (containing `web-tree-sitter.wasm` and
   * `tree-sitter-obschanges.wasm`) and the highlights query from `highlightsSource`.
   * Rejects if anything is missing or incompatible.
   */
  static async load(parsersDir: string, highlightsSource: string): Promise<ParserService> {
    await Parser.init({ locateFile: (file: string) => path.join(parsersDir, file) });
    const language = await Language.load(path.join(parsersDir, "tree-sitter-obschanges.wasm"));
    const parser = new Parser();
    parser.setLanguage(language);
    return new ParserService(parser, new Query(language, highlightsSource));
  }

  /**
   * Returns the tree for the given document version. When `edits` (the changes since the last
   * seen version) are given, the previous tree is updated incrementally; otherwise, or if the
   * incremental path does not reproduce `text`, the document is parsed from scratch.
   */
  update(key: string, version: number, text: string, edits?: TextEdit[]): Tree {
    const previous = this.entries.get(key);
    if (previous && previous.version === version && previous.text === text) return previous.tree;

    let oldTree: Tree | undefined;
    if (previous && edits && edits.length > 0) {
      const edited = this.applyEdits(previous, edits);
      if (edited === text) oldTree = previous.tree;
      else previous.tree.delete();
    } else if (previous) {
      previous.tree.delete();
    }

    const tree = this.parser.parse(text, oldTree) ?? this.parser.parse(text);
    if (!tree) throw new Error("tree-sitter failed to parse the document");
    oldTree?.delete();
    this.entries.set(key, { version, text, tree });
    return tree;
  }

  /** Applies the edits to the previous tree and returns the resulting text. */
  private applyEdits(previous: Entry, edits: TextEdit[]): string {
    // Edits refer to the original text, so apply them from the end to keep earlier offsets valid.
    const ordered = [...edits].sort((a, b) => b.startIndex - a.startIndex);
    let text = previous.text;
    for (const edit of ordered) {
      const newEndIndex = edit.startIndex + edit.newText.length;
      const next = text.slice(0, edit.startIndex) + edit.newText + text.slice(edit.oldEndIndex);
      previous.tree.edit(new Edit({
        startIndex: edit.startIndex,
        oldEndIndex: edit.oldEndIndex,
        newEndIndex,
        startPosition: pointAt(text, edit.startIndex),
        oldEndPosition: pointAt(text, edit.oldEndIndex),
        newEndPosition: pointAt(next, newEndIndex),
      }));
      text = next;
    }
    return text;
  }

  /** Forgets a document (e.g. when it is closed). */
  close(key: string): void {
    this.entries.get(key)?.tree.delete();
    this.entries.delete(key);
  }

  dispose(): void {
    for (const key of [...this.entries.keys()]) this.close(key);
    this.parser.delete();
    this.highlights.delete();
  }
}
