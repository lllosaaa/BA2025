// src/core/fsProjects.ts
// ---------------------------------------------------------
// Project creation using Rust-side create_project command.
// The project name is chosen in HomePage popup.
// ---------------------------------------------------------

import { open, message } from "@tauri-apps/plugin-dialog";
import { join } from "@tauri-apps/api/path";
import { invoke } from "@tauri-apps/api/core";

import { makeProjectInfo, loadSlides, isValidProjectDir } from "./project";
import type { OpenedProject } from "./types";

export async function selectBaseFolder(): Promise<string | null> {
  const baseDir = await open({
    directory: true,
    multiple: false,
    title: "Select folder where the project will be created"
  });

  if (!baseDir || typeof baseDir !== "string") return null;
  return baseDir;
}

export async function createProjectAt(
  baseDir: string,
  projectName: string
): Promise<OpenedProject | null> {
  const projectDir = await join(baseDir, projectName);

  // Rust creates full structure
  await invoke("create_project", { path: projectDir });

  const info = await makeProjectInfo(projectDir);
  const content = await loadSlides(info);

  return { info, content };
}

export async function openExistingProject(): Promise<OpenedProject | null> {
  const dir = await open({
    directory: true,
    multiple: false,
    title: "Open Presentation Project",
  });

  if (!dir || typeof dir !== "string") return null;

  if (!(await isValidProjectDir(dir))) {
    await message("This folder does not contain a valid project.", "Invalid");
    return null;
  }

  const info = await makeProjectInfo(dir);
  const content = await loadSlides(info);

  return { info, content };
}
