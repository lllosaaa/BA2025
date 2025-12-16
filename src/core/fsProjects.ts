// src/core/fsProjects.ts
// ---------------------------------------------------------
// Project selection, creation and opening logic.
// Uses Rust-side commands for creating a project.
// Now also includes image import helper.
// ---------------------------------------------------------

import { open, message } from "@tauri-apps/plugin-dialog";
import { join } from "@tauri-apps/api/path";
import { invoke } from "@tauri-apps/api/core";

import { makeProjectInfo, loadSlides, loadMetadata } from "./project";
import type { OpenedProject } from "./types";
import { exists } from "@tauri-apps/plugin-fs";

/**
 * Lets the user pick a base folder where the project will be created.
 */
export async function selectBaseFolder(): Promise<string | null> {
  const baseDir = await open({
    directory: true,
    multiple: false,
    title: "Select folder where the project will be created",
  });

  if (!baseDir || typeof baseDir !== "string") return null;
  return baseDir;
}

/**
 * Creates a new project inside baseDir/projectName.
 */
export async function createProjectAt(
  baseDir: string,
  projectName: string
): Promise<OpenedProject | null> {
  const projectDir = await join(baseDir, projectName);

  // Rust creates directory and initial files
  await invoke("create_project", { path: projectDir });

  // 🔥 Tell backend the projectDir for project:// protocol
  await invoke("set_project_dir", { path: projectDir });

  // Load project info and slides
  const info = await makeProjectInfo(projectDir);
  try {
    const content = await loadSlides(info);
    const metadata = await loadMetadata(info);
    return { info, content, metadata };
  } catch (err: any) {
    console.error("Unable to read project files (create):", err);
    return null;
  }
}

/**
 * Opens an existing project folder.
 */
export async function openExistingProject(): Promise<OpenedProject | null> {
  const dir = await open({
    directory: true,
    multiple: false,
    title: "Open Presentation Project",
  });

  if (!dir || typeof dir !== "string") return null;

  const slides = await join(dir, "slides.md");
  const slidesExist = await exists(slides);

  if (!slidesExist) {
    await message(
      "This folder does not contain a valid project (slides.md missing).",
      "Invalid Project"
    );
    return null;
  }

  // 🔥 Important: set project directory for asset protocol
  await invoke("set_project_dir", { path: dir });

  const info = await makeProjectInfo(dir);
  try {
    const content = await loadSlides(info);
    const metadata = await loadMetadata(info);
    return { info, content, metadata };
  } catch (err: any) {
    await message(
      `Unable to read project files:\n${err?.message ?? err}`,
      { title: "Permission error" }
    );
    return null;
  }
}

// ---------------------------------------------------------
// Import an image into <projectDir>/assets/
//
// Returns: relative path to be used in Markdown.
// ---------------------------------------------------------
export async function importImageToProject(
  projectDir: string,
  sourcePath: string
): Promise<string> {
  return await invoke<string>("import_image", {
    projectDir,
    sourcePath,
  });
}
