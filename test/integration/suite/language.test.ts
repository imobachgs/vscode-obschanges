import * as assert from "node:assert";
import * as vscode from "vscode";
import { SAMPLE, api, closeAll, open } from "./helpers";

describe("language support", () => {
  afterEach(closeAll);

  it("activates and loads the grammar", async () => {
    await open(SAMPLE);
    assert.strictEqual((await api()).parserLoaded, true);
  });

  it("uses the obschanges language for package.changes", async () => {
    const editor = await open(SAMPLE, "package.changes");
    assert.strictEqual(editor.document.languageId, "obschanges");
  });

  it("does not touch files that do not end in .changes", async () => {
    const editor = await open(SAMPLE, "notes.txt");
    assert.notStrictEqual(editor.document.languageId, "obschanges");
    const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
      "vscode.executeDocumentSymbolProvider",
      editor.document.uri,
    );
    assert.strictEqual(symbols?.length ?? 0, 0);
    const links = await vscode.commands.executeCommand<vscode.DocumentLink[]>(
      "vscode.executeLinkProvider",
      editor.document.uri,
    );
    assert.strictEqual(links?.filter((l) => l.target?.toString().includes("bugzilla")).length ?? 0, 0);
  });

  it("produces semantic tokens for a changes file with the standard legend", async () => {
    const editor = await open(SAMPLE);
    const legend = await vscode.commands.executeCommand<vscode.SemanticTokensLegend>(
      "vscode.provideDocumentSemanticTokensLegend",
      editor.document.uri,
    );
    const tokens = await vscode.commands.executeCommand<vscode.SemanticTokens>(
      "vscode.provideDocumentSemanticTokens",
      editor.document.uri,
    );
    assert.ok(legend.tokenTypes.includes("keyword"));
    assert.ok(tokens.data.length > 0 && tokens.data.length % 5 === 0);
  });
});
