import * as vscode from "vscode";
import { TOKEN_MODIFIERS, TOKEN_TYPES, computeTokens } from "./highlights";
import { findEntries, findReferences } from "./entries";
import { resolveReference } from "./references";
import type { Tree } from "web-tree-sitter";
import type { ParserService } from "./parser";
import { highlightReferences, referenceMap } from "./settings";

export const LANGUAGE = "obschanges";
export const SELECTOR: vscode.DocumentSelector = { language: LANGUAGE };

export const legend = new vscode.SemanticTokensLegend(TOKEN_TYPES, TOKEN_MODIFIERS);

export type TreeOf = (document: vscode.TextDocument) => Tree;

export function semanticTokensProvider(
  service: ParserService,
  treeOf: TreeOf,
  onDidChange: vscode.Event<void>,
): vscode.DocumentSemanticTokensProvider {
  return {
    onDidChangeSemanticTokens: onDidChange,
    provideDocumentSemanticTokens(document) {
      const text = document.getText();
      const tokens = computeTokens(service.highlights, treeOf(document), text, {
        highlightReferences: highlightReferences(),
      });
      const builder = new vscode.SemanticTokensBuilder(legend);
      for (const token of tokens) {
        const start = document.positionAt(token.start);
        builder.push(new vscode.Range(start, document.positionAt(token.end)), token.type, token.modifiers);
      }
      return builder.build();
    },
  };
}

export function linkProvider(
  treeOf: TreeOf,
  onInvalid: (prefix: string) => void,
): vscode.DocumentLinkProvider {
  return {
    provideDocumentLinks(document) {
      if (!highlightReferences()) return [];
      const map = referenceMap();
      const links: vscode.DocumentLink[] = [];
      for (const ref of findReferences(treeOf(document), document.getText())) {
        const url = resolveReference(ref.text, map, onInvalid);
        if (!url) continue;
        try {
          links.push(
            new vscode.DocumentLink(
              new vscode.Range(document.positionAt(ref.start), document.positionAt(ref.end)),
              vscode.Uri.parse(url, true),
            ),
          );
        } catch {
          // A malformed template result is not a link.
        }
      }
      return links;
    },
  };
}

export function hoverProvider(treeOf: TreeOf, onInvalid: (prefix: string) => void): vscode.HoverProvider {
  return {
    provideHover(document, position) {
      if (!highlightReferences()) return undefined;
      const offset = document.offsetAt(position);
      const ref = findReferences(treeOf(document), document.getText()).find(
        (r) => offset >= r.start && offset < r.end,
      );
      const url = ref && resolveReference(ref.text, referenceMap(), onInvalid);
      if (!ref || !url) return undefined;
      // An inline code span keeps `_` and `*` in the URL from being read as Markdown.
      const contents = url.includes("`")
        ? new vscode.MarkdownString().appendText(url)
        : new vscode.MarkdownString(`\`${url}\``);
      return new vscode.Hover(
        contents,
        new vscode.Range(document.positionAt(ref.start), document.positionAt(ref.end)),
      );
    },
  };
}

export function symbolProvider(treeOf: TreeOf): vscode.DocumentSymbolProvider {
  return {
    provideDocumentSymbols(document) {
      return findEntries(treeOf(document), document.getText()).map((entry) => {
        const start = document.positionAt(entry.start);
        const range = new vscode.Range(start, document.positionAt(entry.end));
        return new vscode.DocumentSymbol(
          entry.label,
          "",
          vscode.SymbolKind.Event,
          range,
          document.lineAt(start.line).range,
        );
      });
    },
  };
}
