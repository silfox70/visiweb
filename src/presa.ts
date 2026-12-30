// SPDX-License-Identifier: GPL-3.0-only
// Dove si incontrano l'editor e il ponte per Claude: una presa locale, che i siti web non possono raggiungere.
import { homedir, userInfo } from "node:os";
import { join } from "node:path";

export function percorsoPresa(): string {
  if (process.env.EDITOR_VISIVO_PRESA) return process.env.EDITOR_VISIVO_PRESA;
  if (process.platform === "win32") return `\\\\.\\pipe\\editor-visivo-${userInfo().username}`;
  const base = process.platform === "darwin" ? join(homedir(), "Library", "Application Support") : process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
  return join(base, "Editor visivo", "claude.sock");
}
