// src/core/project.ts
// ---------------------------------------------------------
// Project filesystem model.
// Creation of the project (folders + files) is done in Rust.
// JS only reads / writes the slides file.
// ---------------------------------------------------------

import { join } from "@tauri-apps/api/path";
import { readTextFile, writeTextFile, exists } from "@tauri-apps/plugin-fs";

export interface ProjectInfo {
  projectDir: string;
  slidesPath: string;
  assetsDir: string;
  metadataPath: string;
}

export interface ProjectMetadata {
  title?: string;
  author?: string;
  theme?: string;
  date?: string;
  transition?: string;
  reveal_version?: string;
  custom_css?: string;
  custom_js?: string;
}

const DEFAULT_METADATA: ProjectMetadata = {
  theme: "moon",
  transition: "fade",
  reveal_version: "5.0.2",
  custom_css: "",
  custom_js: "",
};

export async function makeProjectInfo(projectDir: string): Promise<ProjectInfo> {
  return {
    projectDir,
    slidesPath: await join(projectDir, "slides.md"),
    assetsDir: await join(projectDir, "assets"),
    metadataPath: await join(projectDir, "metadata.json")
  };
}

/**
 * Validate project structure created via Rust.
 */
export async function isValidProjectDir(dir: string): Promise<boolean> {
  const slides = await join(dir, "slides.md");
  const assets = await join(dir, "assets");
  return (await exists(slides)) && (await exists(assets));
}

/**
 * Load slides.md
 */
export async function loadSlides(info: ProjectInfo): Promise<string> {
  return await readTextFile(info.slidesPath);
}

/**
 * Load metadata.json with sensible defaults.
 */
export async function loadMetadata(info: ProjectInfo): Promise<ProjectMetadata> {
  try {
    const hasFile = await exists(info.metadataPath);
    if (!hasFile) return {};

    const raw = await readTextFile(info.metadataPath);
    const parsed = JSON.parse(raw) as ProjectMetadata;
    return { ...DEFAULT_METADATA, ...parsed };
  } catch {
    // If missing or invalid, fall back to empty metadata to let frontmatter drive defaults
    return {};
  }
}

/**
 * Save metadata.json, merging over defaults.
 */
export async function saveMetadata(
  info: ProjectInfo,
  metadata: ProjectMetadata
): Promise<void> {
  const payload = { ...DEFAULT_METADATA, ...metadata };
  await writeTextFile(info.metadataPath, JSON.stringify(payload, null, 2));
}

/**
 * Save slides.md
 */
export async function saveSlides(info: ProjectInfo, content: string): Promise<void> {
  await writeTextFile(info.slidesPath, content);
}
