// src/core/fs.ts
// ---------------------------
// File system utilities for opening and saving presentations.
// Uses Tauri plugins: dialog + fs
// ---------------------------

import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";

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

    // Support both string and object returns
    if (typeof selected === "string") {
      path = selected;
    } else if (typeof selected === "object" && "path" in selected) {
      path = (selected as any).path;
    }
  }

  if (!path) {
    console.warn("❌ No path available for saving");
    return null;
  }

  console.log("💾 Writing file:", path);
  await writeTextFile(path, content).catch((err) => {
    console.error("❌ Write failed:", err);
  });

  return path;
}
