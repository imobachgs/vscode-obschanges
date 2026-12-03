import * as assert from "node:assert";
import * as vscode from "vscode";
import { SAMPLE, SEP, api, closeAll, open, place } from "./helpers";

const cursorOffset = (editor: vscode.TextEditor) => editor.document.offsetAt(editor.selection.active);
const starts = [...SAMPLE.matchAll(new RegExp(SEP, "g"))].map((m) => m.index!);

describe("update datetime", () => {
  let messages: string[];
  let restore: () => void;

  beforeEach(async () => {
    const { host } = await api();
    const { now, showInformation } = host;
    messages = [];
    host.now = () => new Date("2026-12-02T07:06:28Z");
    host.showInformation = (m) => void messages.push(m);
    restore = () => Object.assign(host, { now, showInformation });
  });
  afterEach(async () => {
    restore();
    await closeAll();
  });

  it("is not bound to a key by default", () => {
    const extension = vscode.extensions.getExtension("imobachgs.vscode-obschanges")!;
    assert.strictEqual(extension.packageJSON.contributes.keybindings, undefined);
  });

  it("updates the header of the spec example and nothing else", async () => {
    const text = `${SEP}\nTue Dec  1 10:00:00 UTC 2026 - John Roe <john@example.com>\n\n- Initial version\n`;
    const editor = await open(text);
    place(editor, text.indexOf("Initial"));
    await vscode.commands.executeCommand("obschanges.updateDatetime");
    assert.strictEqual(
      editor.document.getText(),
      text.replace("Tue Dec  1 10:00:00 UTC 2026", "Wed Dec  2 07:06:28 UTC 2026"),
    );
  });

  it("changes only the entry at the cursor", async () => {
    const editor = await open(SAMPLE);
    place(editor, SAMPLE.indexOf("Second entry"));
    (await api()).host.now = () => new Date("2026-12-04T09:10:11Z");
    await vscode.commands.executeCommand("obschanges.updateDatetime");
    assert.strictEqual(
      editor.document.getText(),
      SAMPLE.replace("Wed Dec  2 07:06:28 UTC 2026", "Fri Dec  4 09:10:11 UTC 2026"),
    );
  });

  it("keeps the cursor on the same text and is a single undo step", async () => {
    const editor = await open(SAMPLE);
    const offset = SAMPLE.indexOf("Third entry") + 4;
    place(editor, offset);
    await vscode.commands.executeCommand("obschanges.updateDatetime");
    const after = editor.document.getText();
    assert.strictEqual(after.slice(cursorOffset(editor) - 4, cursorOffset(editor) + 7), "Third entry");
    await vscode.commands.executeCommand("undo");
    assert.strictEqual(editor.document.getText(), SAMPLE);
  });

  it("shows a message and leaves the buffer unchanged outside an entry", async () => {
    const text = `Some preamble\n\n${SAMPLE}`;
    const editor = await open(text);
    place(editor, 3);
    await vscode.commands.executeCommand("obschanges.updateDatetime");
    assert.strictEqual(editor.document.getText(), text);
    assert.strictEqual(messages.length, 1);
  });
});

describe("outline and navigation", () => {
  afterEach(closeAll);

  it("lists entries labelled `<datetime> — <author name>` in file order", async () => {
    const editor = await open(SAMPLE);
    const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
      "vscode.executeDocumentSymbolProvider",
      editor.document.uri,
    );
    assert.deepStrictEqual(
      symbols.map((s) => s.name),
      [
        "Tue Dec  1 10:00:00 UTC 2026 — John Roe",
        "Wed Dec  2 07:06:28 UTC 2026 — Jane Doe",
        "Thu Dec  3 08:00:00 UTC 2026 — Jane Doe",
      ],
    );
    assert.deepStrictEqual(
      symbols.map((s) => editor.document.offsetAt(s.selectionRange.start)),
      starts,
    );
  });

  it("moves to the next entry", async () => {
    const editor = await open(SAMPLE);
    place(editor, SAMPLE.indexOf("Initial version"));
    await vscode.commands.executeCommand("obschanges.nextEntry");
    assert.strictEqual(cursorOffset(editor), starts[1]);
  });

  it("moves to the start of the current entry, then the previous one", async () => {
    const editor = await open(SAMPLE);
    place(editor, SAMPLE.indexOf("Second entry"));
    await vscode.commands.executeCommand("obschanges.previousEntry");
    assert.strictEqual(cursorOffset(editor), starts[1]);
    await vscode.commands.executeCommand("obschanges.previousEntry");
    assert.strictEqual(cursorOffset(editor), starts[0]);
  });

  it("does not move or fail at the boundaries", async () => {
    const editor = await open(SAMPLE);
    place(editor, starts[0]);
    await vscode.commands.executeCommand("obschanges.previousEntry");
    assert.strictEqual(cursorOffset(editor), starts[0]);
    place(editor, SAMPLE.indexOf("Third entry"));
    const before = cursorOffset(editor);
    await vscode.commands.executeCommand("obschanges.nextEntry");
    assert.strictEqual(cursorOffset(editor), before);
  });
});
