// src/core/fs.ts
// -------------------------------------------------------------
// File system utilities for opening and saving presentations.
// Adds recent file tracking via Rust command append_recent_entry.
// -------------------------------------------------------------

import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { invoke } from "@tauri-apps/api/core";

/**
 * Opens an existing presentation file from disk.
 */
export async function openProject(): Promise<{ path: string; content: string } | null> {
  const selected = await open({
    multiple: false,
    filters: [{ name: "Markdown", extensions: ["md", "reveal.md"] }],
  });
  if (!selected || typeof selected !== "string") return null;

  const content = await readTextFile(selected);

  // ✅ Update recent.json in Rust backend
  try {
    await invoke("append_recent_entry", { path: selected });
    console.log("🕓 Added to recent.json:", selected);
  } catch (e) {
    console.warn("⚠️ Failed to update recent.json:", e);
  }

  return { path: selected, content };
}

/**
 * Saves a presentation file. If `existingPath` is not provided, shows a Save dialog.
 * Returns the path of the saved file, or null if cancelled.
 */
export async function saveProject(
  content: string,
  existingPath?: string
): Promise<string | null> {
  let path: string | undefined = existingPath;

  if (!path) {
    const selected = await save({
      filters: [{ name: "Markdown", extensions: ["md"] }],
      title: "Save Presentation As…",
    });

    if (!selected) {
      console.warn("❌ Save cancelled or invalid path");
      return null;
    }

    if (typeof selected === "string") path = selected;
  }

  if (!path) return null;

  await writeTextFile(path, content);

  // ✅ Update recent.json
  try {
    await invoke("append_recent_entry", { path });
    console.log("🕓 Updated recent.json with:", path);
  } catch (e) {
    console.warn("⚠️ Failed to update recent.json:", e);
  }

  return path;
}
