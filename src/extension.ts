import * as vscode from "vscode";
import { registerCommands } from "./commands";
import { createHost, type Host } from "./host";
import { tryLoadParser } from "./loader";
import {
  LANGUAGE,
  SELECTOR,
  hoverProvider,
  legend,
  linkProvider,
  semanticTokensProvider,
  symbolProvider,
} from "./providers";
import type { TextEdit } from "./parser";
import { invalidMappingWarner } from "./settings";

/** What `activate` returns; used by the integration tests. */
export interface ExtensionApi {
  host: Host;
  /** False when the grammar could not be loaded. */
  parserLoaded: boolean;
}

export async function activate(context: vscode.ExtensionContext): Promise<ExtensionApi> {
  const host = createHost();
  const api: ExtensionApi = { host, parserLoaded: false };

  // Always indirect through `api.host`, so tests can replace the members.
  const liveHost: Host = {
    openExternal: (uri) => api.host.openExternal(uri),
    showInformation: (m) => api.host.showInformation(m),
    showWarning: (m) => api.host.showWarning(m),
    showError: (m) => api.host.showError(m),
    now: () => api.host.now(),
  };

  const service = await tryLoadParser(context.extensionPath, (m) => liveHost.showError(m));
  // Gates the palette entries, so a broken install shows no dead commands.
  await vscode.commands.executeCommand("setContext", "obschanges.parserLoaded", service !== undefined);
  if (!service) return api;
  api.parserLoaded = true;
  context.subscriptions.push({ dispose: () => service.dispose() });

  const treeOf = (document: vscode.TextDocument) =>
    service.update(document.uri.toString(), document.version, document.getText());
  const onInvalid = invalidMappingWarner(liveHost);

  const tokensChanged = new vscode.EventEmitter<void>();
  const registerLinkAndHover = () =>
    vscode.Disposable.from(
      vscode.languages.registerDocumentLinkProvider(SELECTOR, linkProvider(treeOf, onInvalid)),
      vscode.languages.registerHoverProvider(SELECTOR, hoverProvider(treeOf, onInvalid)),
    );
  let linksAndHover = registerLinkAndHover();

  context.subscriptions.push(
    tokensChanged,
    { dispose: () => linksAndHover.dispose() },
    vscode.languages.registerDocumentSemanticTokensProvider(
      SELECTOR,
      semanticTokensProvider(service, treeOf, tokensChanged.event),
      legend,
    ),
    vscode.languages.registerDocumentSymbolProvider(SELECTOR, symbolProvider(treeOf)),
    ...registerCommands(liveHost, treeOf, onInvalid),

    // Keep the tree incremental: feed the edits to the parser as they happen.
    vscode.workspace.onDidChangeTextDocument((event) => {
      const { document } = event;
      if (document.languageId !== LANGUAGE || event.contentChanges.length === 0) return;
      const edits: TextEdit[] = event.contentChanges.map((c) => ({
        startIndex: c.rangeOffset,
        oldEndIndex: c.rangeOffset + c.rangeLength,
        newText: c.text,
      }));
      service.update(document.uri.toString(), document.version, document.getText(), edits);
    }),
    vscode.workspace.onDidCloseTextDocument((document) => service.close(document.uri.toString())),

    // Registering the link provider again is how VS Code is told to recompute the links.
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (!event.affectsConfiguration("obschanges")) return;
      linksAndHover.dispose();
      linksAndHover = registerLinkAndHover();
      tokensChanged.fire();
    }),
  );

  return api;
}

export function deactivate(): void {}
