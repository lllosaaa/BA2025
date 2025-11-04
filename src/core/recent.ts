// src/core/recent.ts
// ----------------------------------------------------
// Simple manager for "recent files" list.
// Reads/writes an existing file managed by Rust backend:
// ~/Library/Application Support/com.ba-hs25/recent.json
// ----------------------------------------------------

import { readTextFile, writeTextFile, exists } from "@tauri-apps/plugin-fs";
import { appDataDir } from "@tauri-apps/api/path"; // must match backend path

export interface RecentItem {
  path: string;
  lastOpened: string; // ISO date string
}

const RECENT_FILE = "recent.json";

/**
 * Returns the path to the recent.json file in appDataDir.
 */
async function getRecentFilePath(): Promise<string> {
  const dir = await appDataDir();
  return `${dir}${RECENT_FILE}`;
}

/**
 * Read the recent files list.
 * If something goes wrong, returns [] but never creates a file.
 */
export async function loadRecentFiles(): Promise<RecentItem[]> {
  try {
    const filePath = await getRecentFilePath();
    const fileExists = await exists(filePath);
    if (!fileExists) {
      console.warn("⚠️ recent.json not found:", filePath);
      return [];
    }

    const text = await readTextFile(filePath);
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item) =>
          typeof item.path === "string" && typeof item.lastOpened === "string"
      );
    }
  } catch (err) {
    console.error("❌ Failed to read recent.json:", err);
  }
  return [];
}

/**
 * Save the recent files list.
 * Does not create any directory or file — assumes it exists.
 */
export async function saveRecentFiles(list: RecentItem[]): Promise<void> {
  try {
    const filePath = await getRecentFilePath();
    const fileExists = await exists(filePath);
    if (!fileExists) {
      console.warn("⚠️ Cannot save recent.json because file is missing:", filePath);
      return;
    }

    await writeTextFile(filePath, JSON.stringify(list, null, 2));
    console.log("✅ Updated recent.json:", filePath, "items:", list.length);
  } catch (err) {
    console.error("❌ Failed to write recent.json:", err);
  }
}

/**
 * Add or update an entry.
 */
export async function addRecentFile(path: string): Promise<void> {
  console.log("🕓 addRecentFile:", path);

  const recent = await loadRecentFiles();
  const now = new Date().toISOString();

  const filtered = recent.filter((r) => r.path !== path);
  const updated = [{ path, lastOpened: now }, ...filtered].slice(0, 10);

  await saveRecentFiles(updated);
}

/**
 * Cleanup invalid paths (removes files that no longer exist).
 */
export async function cleanupRecentFiles(): Promise<void> {
  const recent = await loadRecentFiles();
  const valid: RecentItem[] = [];

  for (const item of recent) {
    try {
      const ok = await exists(item.path);
      if (ok) valid.push(item);
    } catch {
      // ignore
    }
  }

  if (valid.length !== recent.length) {
    console.log("🧹 Cleaned up invalid recent entries");
    await saveRecentFiles(valid);
  }
}
