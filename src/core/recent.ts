// src/core/recent.ts
// -------------------------------------
// Manage "recent files" list stored in appDataDir/recent.json
// -------------------------------------

import { readTextFile, writeTextFile, exists, create } from "@tauri-apps/plugin-fs";
import { appDataDir } from "@tauri-apps/api/path";

export interface RecentItem {
  path: string;
  lastOpened: string; // ISO date string
}

const RECENT_FILE = "recent.json";

async function getRecentFilePath(): Promise<string> {
  const dir = await appDataDir();
  return `${dir}${RECENT_FILE}`;
}

/**
 * Read recent file list from disk.
 */
export async function loadRecentFiles(): Promise<RecentItem[]> {
  const filePath = await getRecentFilePath();
  const fileExists = await exists(filePath);

  console.log("📄 loadRecentFiles() ->", filePath, "exists:", fileExists);

  if (!fileExists) return [];

  try {
    const text = await readTextFile(filePath);
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed.filter((item) => typeof item.path === "string");
    }
  } catch (e) {
    console.warn("⚠️ Failed to load recent.json:", e);
  }
  return [];
}

/**
 * Save recent file list to disk.
 */
export async function saveRecentFiles(list: RecentItem[]): Promise<void> {
  const dir = await appDataDir();
  const filePath = `${dir}${RECENT_FILE}`;

  const hasDir = await exists(dir);
  if (!hasDir) {
    await create(dir);
    console.log("📁 Created appDataDir:", dir);
  }

  console.log("💾 Writing recent.json ->", filePath, "items:", list.length);

  try {
    await writeTextFile(filePath, JSON.stringify(list, null, 2));
    console.log("✅ recent.json saved successfully");
  } catch (err) {
    console.error("❌ Failed to write recent.json:", err);
  }
}

/**
 * Add or update an entry in recent.json.
 */
export async function addRecentFile(path: string): Promise<void> {
  console.log("🕓 addRecentFile called with:", path);

  const recent = await loadRecentFiles();
  const now = new Date().toISOString();

  const filtered = recent.filter((r) => r.path !== path);
  const updated = [{ path, lastOpened: now }, ...filtered].slice(0, 10); // keep 10 max

  await saveRecentFiles(updated);
}

/**
 * Remove invalid paths (cleanup)
 */
export async function cleanupRecentFiles(): Promise<void> {
  const recent = await loadRecentFiles();
  const valid: RecentItem[] = [];

  for (const item of recent) {
    try {
      const ok = await exists(item.path);
      if (ok) valid.push(item);
    } catch {
      // ignore invalid entries
    }
  }

  if (valid.length !== recent.length) {
    await saveRecentFiles(valid);
  }
}
