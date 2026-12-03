import type { Query, Tree } from "web-tree-sitter";

/** Standard semantic token types and modifiers only, so any theme styles them. */
export const TOKEN_TYPES = ["operator", "variable", "number", "function", "comment", "keyword", "string"];
export const TOKEN_MODIFIERS = ["readonly", "documentation"];

export interface Token {
  start: number;
  end: number;
  type: string;
  modifiers: string[];
}

/** Query capture → semantic token. `string` is mapped to `markup.underline.link` in package.json. */
const CAPTURES: Record<string, { type: string; modifiers: string[] }> = {
  "punctuation.delimiter": { type: "operator", modifiers: [] },
  constant: { type: "variable", modifiers: ["readonly"] },
  number: { type: "number", modifiers: [] },
  "string.special": { type: "function", modifiers: [] },
  "string.special.url": { type: "comment", modifiers: ["documentation"] },
  "punctuation.special": { type: "keyword", modifiers: [] },
  "markup.link.label": { type: "string", modifiers: [] },
};

export const REFERENCE_CAPTURE = "markup.link.label";

export function computeTokens(
  query: Query,
  tree: Tree,
  text: string,
  options: { highlightReferences: boolean },
): Token[] {
  const tokens: Token[] = [];
  for (const { name, node } of query.captures(tree.rootNode)) {
    const mapped = CAPTURES[name];
    if (!mapped) continue;
    if (name === REFERENCE_CAPTURE && !options.highlightReferences) continue;
    // Nodes such as the separator include their line break and trailing blanks.
    const end = node.startIndex + text.slice(node.startIndex, node.endIndex).trimEnd().length;
    if (end > node.startIndex) {
      tokens.push({ start: node.startIndex, end, type: mapped.type, modifiers: mapped.modifiers });
    }
  }
  return tokens.sort((a, b) => a.start - b.start);
}
