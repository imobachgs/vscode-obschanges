import * as vscode from "vscode";
import type { Host } from "./host";

export function highlightReferences(): boolean {
  return vscode.workspace.getConfiguration("obschanges").get<boolean>("highlightReferences", true);
}

export function referenceMap(): Record<string, unknown> {
  const value = vscode.workspace.getConfiguration("obschanges").get<unknown>("references", {});
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** Builds an `onInvalid` callback for `resolveReference` that warns once per prefix. */
export function invalidMappingWarner(host: Host): (prefix: string) => void {
  const warned = new Set<string>();
  return (prefix) => {
    if (warned.has(prefix)) return;
    warned.add(prefix);
    host.showWarning(
      `OBS Changes: the mapping for "${prefix}" in obschanges.references must be a URL template string; ignoring it.`,
    );
  };
}
