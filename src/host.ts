import * as vscode from "vscode";

/**
 * The few interactions with the outside world the commands perform. Tests replace the members
 * (through the object returned by `activate`) to observe them or to make them deterministic.
 */
export interface Host {
  openExternal(uri: vscode.Uri): Thenable<boolean>;
  showInformation(message: string): void;
  showWarning(message: string): void;
  showError(message: string): void;
  now(): Date;
}

export function createHost(): Host {
  return {
    openExternal: (uri) => vscode.env.openExternal(uri),
    showInformation: (message) => void vscode.window.showInformationMessage(message),
    showWarning: (message) => void vscode.window.showWarningMessage(message),
    showError: (message) => void vscode.window.showErrorMessage(message),
    now: () => new Date(),
  };
}
