import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";

export async function openProject(): Promise<{ path: string; content: string } | null> {
  const path = await open({ multiple: false, filters: [{ name: "Markdown", extensions: ["md"] }] });
  if (!path) return null;
  const content = await readTextFile(path as string);
  return { path: path as string, content };
}

export async function saveProject(content: string): Promise<string | null> {
  const path = await save({ filters: [{ name: "Markdown", extensions: ["md"] }] });
  if (!path) return null;
  await writeTextFile(path, content);
  return path;
}
