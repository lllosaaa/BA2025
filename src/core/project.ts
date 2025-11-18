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
 * Save slides.md
 */
export async function saveSlides(info: ProjectInfo, content: string): Promise<void> {
  await writeTextFile(info.slidesPath, content);
}
