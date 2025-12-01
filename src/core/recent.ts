// src/core/recent.ts
// ----------------------------------------------------
// Manages recent PROJECTS.
// A recent item is a DIRECTORY containing:
//   slides.md
//   assets/
//   metadata.json
// ----------------------------------------------------

import { readTextFile, writeTextFile, exists, mkdir } from "@tauri-apps/plugin-fs";
import { join, appDataDir } from "@tauri-apps/api/path";

export interface RecentItem {
  path: string;        // absolute folder path (project folder)
  lastOpened: string;  // ISO date
}

const RECENT_FILE = "recent.json";

/**
 * Returns the absolute path to recent.json inside the Tauri app data directory.
 */
async function getRecentFilePath(): Promise<string> {
  const dir = await appDataDir();
  return await join(dir, RECENT_FILE);
}

/**
 * Loads the list of recent projects.
 * If the file does not exist, returns [].
 */
export async function loadRecentFiles(): Promise<RecentItem[]> {
  try {
    const filePath = await getRecentFilePath();
    const fileExists = await exists(filePath);
    if (!fileExists) return [];

    const text = await readTextFile(filePath);
    const parsed = JSON.parse(text);

    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => typeof item.path === "string" && typeof item.lastOpened === "string"
    );
  } catch {
    return [];
  }
}

/**
 * Saves the full recent.json file.
 * IMPORTANT: Always create the file if missing.
 */
export async function saveRecentFiles(list: RecentItem[]): Promise<void> {
  try {
    const filePath = await getRecentFilePath();

    // Ensure directory exists (first run / dev mode)
    const dir = await appDataDir();
    await mkdir(dir, { recursive: true });

    // Always write the file, even if it did not exist
    await writeTextFile(filePath, JSON.stringify(list, null, 2));
  } catch (err) {
    console.error("Failed writing recent.json:", err);
  }
}

/**
 * Inserts or updates a recent entry.
 * Keeps at most the last 5 items.
 */
export async function addRecentFile(projectDir: string): Promise<void> {
  const recent = await loadRecentFiles();

  const now = new Date().toISOString();
  const filtered = recent.filter((r) => r.path !== projectDir);

  const updated = [{ path: projectDir, lastOpened: now }, ...filtered].slice(0, 5);
  await saveRecentFiles(updated);
}

/**
 * Removes recent entries whose project folder or slides.md is missing.
 */
export async function cleanupRecentFiles(): Promise<void> {
  const recent = await loadRecentFiles();
  const valid: RecentItem[] = [];

  for (const item of recent) {
    const slidesPath = await join(item.path, "slides.md");
    try {
      if (await exists(slidesPath)) {
        valid.push(item);
      }
    } catch {
      // ignore
    }
  }

  if (valid.length !== recent.length) {
    await saveRecentFiles(valid);
  }
}
