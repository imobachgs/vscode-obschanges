import * as assert from "node:assert";
import * as vscode from "vscode";
import { SAMPLE, api, closeAll, open, place, setConfig } from "./helpers";

const links = (uri: vscode.Uri) =>
  vscode.commands.executeCommand<vscode.DocumentLink[]>("vscode.executeLinkProvider", uri);

const textAt = (editor: vscode.TextEditor, range: vscode.Range) => editor.document.getText(range);

describe("reference links", () => {
  afterEach(async () => {
    await setConfig("references", undefined);
    await setConfig("highlightReferences", undefined);
    await closeAll();
  });

  it("makes resolved references links with the right target and leaves others alone", async () => {
    const editor = await open(SAMPLE);
    const result = await links(editor.document.uri);
    const targets = new Map(result.map((l) => [textAt(editor, l.range), l.target?.toString(true)]));
    assert.strictEqual(targets.get("bsc#12345"), "https://bugzilla.suse.com/show_bug.cgi?id=12345");
    assert.strictEqual(targets.get("boo#7"), "https://bugzilla.opensuse.org/show_bug.cgi?id=7");
    assert.strictEqual(targets.get("jsc#PED-17039"), "https://jira.suse.com/browse/PED-17039");
    assert.strictEqual(targets.get("gh#agama-project/agama#42"), "https://github.com/agama-project/agama/issues/42");
    assert.strictEqual(targets.get("CVE-2024-12345"), "https://www.cve.org/CVERecord?id=CVE-2024-12345");
    assert.ok(!targets.has("abc#111"), "unresolved reference is not a link");
  });

  it("updates a link when the reference is edited", async () => {
    const editor = await open(SAMPLE);
    const start = editor.document.positionAt(SAMPLE.indexOf("bsc#12345") + "bsc#".length);
    await editor.edit((b) => b.replace(new vscode.Range(start, start.translate(0, 5)), "99"));
    const result = await links(editor.document.uri);
    assert.ok(result.some((l) => l.target?.toString(true) === "https://bugzilla.suse.com/show_bug.cgi?id=99"));
    assert.ok(!result.some((l) => l.target?.toString(true).endsWith("12345") && textAt(editor, l.range) === "bsc#12345"));
  });

  it("applies the user mapping setting, including overrides", async () => {
    const editor = await open(SAMPLE);
    await setConfig("references", {
      abc: "https://tracker.example/{id}",
      bsc: "https://mine.example/{id}",
    });
    const targets = new Map((await links(editor.document.uri)).map((l) => [textAt(editor, l.range), l.target?.toString(true)]));
    assert.strictEqual(targets.get("abc#111"), "https://tracker.example/111");
    assert.strictEqual(targets.get("bsc#12345"), "https://mine.example/12345");
  });

  it("warns once about a non-string mapping and keeps the other references working", async () => {
    const warnings: string[] = [];
    const extension = await api();
    const original = extension.host.showWarning;
    extension.host.showWarning = (m) => void warnings.push(m);
    try {
      const editor = await open(SAMPLE);
      await setConfig("references", { abc: 42 });
      await links(editor.document.uri);
      await links(editor.document.uri);
      const result = await links(editor.document.uri);
      assert.strictEqual(warnings.length, 1);
      assert.ok(result.some((l) => textAt(editor, l.range) === "bsc#12345"));
      assert.ok(!result.some((l) => textAt(editor, l.range) === "abc#111"));
    } finally {
      extension.host.showWarning = original;
    }
  });

  it("shows the URL on hover", async () => {
    const editor = await open(SAMPLE);
    const position = editor.document.positionAt(SAMPLE.indexOf("boo#7") + 1);
    const hovers = await vscode.commands.executeCommand<vscode.Hover[]>(
      "vscode.executeHoverProvider",
      editor.document.uri,
      position,
    );
    const text = hovers.flatMap((h) => h.contents).map((c) => (typeof c === "string" ? c : c.value)).join("\n");
    assert.ok(text.includes("https://bugzilla.opensuse.org/show_bug.cgi?id=7"), text);
  });

  it("has no reference links when highlighting is off", async () => {
    const editor = await open(SAMPLE);
    await setConfig("highlightReferences", false);
    const result = await links(editor.document.uri);
    assert.strictEqual(result.filter((l) => /^(bsc|boo|jsc|gh|CVE)/.test(textAt(editor, l.range))).length, 0);
  });

  it("drops reference tokens when highlighting is off", async () => {
    const editor = await open(SAMPLE);
    const count = async () =>
      (await vscode.commands.executeCommand<vscode.SemanticTokens>("vscode.provideDocumentSemanticTokens", editor.document.uri))
        .data.length / 5;
    const on = await count();
    await setConfig("highlightReferences", false);
    const off = await count();
    assert.strictEqual(on - off, 6, "six references in the sample");
  });

  describe("follow reference at cursor", () => {
    let opened: string[];
    let messages: string[];
    let restore: () => void;

    beforeEach(async () => {
      const { host } = await api();
      const { openExternal, showInformation } = host;
      opened = [];
      messages = [];
      host.openExternal = async (uri) => (opened.push(uri.toString(true)), true);
      host.showInformation = (m) => void messages.push(m);
      restore = () => Object.assign(host, { openExternal, showInformation });
    });
    afterEach(() => restore());

    it("opens the URL when the cursor is on a reference", async () => {
      const editor = await open(SAMPLE);
      place(editor, SAMPLE.indexOf("boo#7") + 2);
      await vscode.commands.executeCommand("obschanges.followReference");
      assert.deepStrictEqual(opened, ["https://bugzilla.opensuse.org/show_bug.cgi?id=7"]);
      assert.deepStrictEqual(messages, []);
    });

    it("explains when the cursor is on plain text", async () => {
      const editor = await open(SAMPLE);
      place(editor, SAMPLE.indexOf("Second entry") + 3);
      await vscode.commands.executeCommand("obschanges.followReference");
      assert.deepStrictEqual(opened, []);
      assert.strictEqual(messages.length, 1);
      assert.match(messages[0], /no reference with a known URL/);
    });

    it("explains when the reference has no mapping", async () => {
      const editor = await open(SAMPLE);
      place(editor, SAMPLE.indexOf("abc#111") + 1);
      await vscode.commands.executeCommand("obschanges.followReference");
      assert.deepStrictEqual(opened, []);
      assert.match(messages[0], /no reference with a known URL/);
    });
  });
});
