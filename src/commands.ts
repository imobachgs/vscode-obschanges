import * as vscode from "vscode";
import { formatDatetime } from "./datetime";
import { entryAt, findEntries, findReferences, nextEntryStart, previousEntryStart, referenceAt } from "./entries";
import type { Host } from "./host";
import { LANGUAGE, type TreeOf } from "./providers";
import { resolveReference } from "./references";
import { referenceMap } from "./settings";

function activeChangesEditor(host: Host): vscode.TextEditor | undefined {
  const editor = vscode.window.activeTextEditor;
  if (editor?.document.languageId === LANGUAGE) return editor;
  host.showInformation("OBS Changes: open a .changes file to use this command");
  return undefined;
}

export function registerCommands(
  host: Host,
  treeOf: TreeOf,
  onInvalid: (prefix: string) => void,
): vscode.Disposable[] {
  const followReference = async () => {
    const editor = activeChangesEditor(host);
    if (!editor) return;
    const { document } = editor;
    const offset = document.offsetAt(editor.selection.active);
    const ref = referenceAt(findReferences(treeOf(document), document.getText()), offset);
    const url = ref && resolveReference(ref.text, referenceMap(), onInvalid);
    if (!url) {
      host.showInformation("OBS Changes: there is no reference with a known URL at the cursor");
      return;
    }
    await host.openExternal(vscode.Uri.parse(url, true));
  };

  const updateDatetime = async () => {
    const editor = activeChangesEditor(host);
    if (!editor) return;
    const { document } = editor;
    const text = document.getText();
    const entries = findEntries(treeOf(document), text);
    const entry = entryAt(entries, document.offsetAt(editor.selection.active), text.length);
    if (!entry?.datetime) {
      host.showInformation("OBS Changes: the cursor is not inside an entry with a datetime");
      return;
    }
    const { start, end } = entry.datetime;
    const range = new vscode.Range(document.positionAt(start), document.positionAt(end));
    await editor.edit((builder) => builder.replace(range, formatDatetime(host.now())), {
      undoStopBefore: true,
      undoStopAfter: true,
    });
  };

  const move = (pick: typeof nextEntryStart) => () => {
    const editor = activeChangesEditor(host);
    if (!editor) return;
    const { document } = editor;
    const entries = findEntries(treeOf(document), document.getText());
    const target = pick(entries, document.offsetAt(editor.selection.active));
    if (target === undefined) return;
    const position = document.positionAt(target);
    editor.selection = new vscode.Selection(position, position);
    editor.revealRange(new vscode.Range(position, position));
  };

  return [
    vscode.commands.registerCommand("obschanges.followReference", followReference),
    vscode.commands.registerCommand("obschanges.updateDatetime", updateDatetime),
    vscode.commands.registerCommand("obschanges.nextEntry", move(nextEntryStart)),
    vscode.commands.registerCommand("obschanges.previousEntry", move(previousEntryStart)),
  ];
}
