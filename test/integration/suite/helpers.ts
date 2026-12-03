import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as vscode from "vscode";
import type { ExtensionApi } from "../../../src/extension";

export const SEP = "-------------------------------------------------------------------";

export const SAMPLE = `${SEP}
Tue Dec  1 10:00:00 UTC 2026 - John Roe <john@example.com>

- Initial version bsc#12345 and abc#111
- Fix gh#agama-project/agama#42, jsc#PED-17039 and CVE-2024-12345

${SEP}
Wed Dec  2 07:06:28 UTC 2026 - Jane Doe <jane@example.com>

- Second entry boo#7

${SEP}
Thu Dec  3 08:00:00 UTC 2026 - Jane Doe <jane@example.com>

- Third entry
`;

export async function api(): Promise<ExtensionApi> {
  const extension = vscode.extensions.getExtension<ExtensionApi>("imobachgs.vscode-obschanges");
  if (!extension) throw new Error("extension not found");
  return extension.isActive ? extension.exports : extension.activate();
}

/** Writes `content` to `<tmp>/<name>` and opens it in an editor. */
export async function open(content: string, name = "package.changes"): Promise<vscode.TextEditor> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "obschanges-"));
  const file = path.join(dir, name);
  fs.writeFileSync(file, content);
  const document = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
  return vscode.window.showTextDocument(document);
}

export function place(editor: vscode.TextEditor, offset: number): void {
  const position = editor.document.positionAt(offset);
  editor.selection = new vscode.Selection(position, position);
}

export async function setConfig(key: string, value: unknown): Promise<void> {
  await vscode.workspace.getConfiguration("obschanges").update(key, value, vscode.ConfigurationTarget.Global);
}

export async function closeAll(): Promise<void> {
  await vscode.commands.executeCommand("workbench.action.closeAllEditors");
}
