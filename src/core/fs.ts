import { open, save } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';

export async function openMarkdown(): Promise<{ path: string; content: string } | null> {
  const selected = await open({ filters: [{ name: 'Slides', extensions: ['md','mdx','markdown'] }] });
  if (!selected || Array.isArray(selected)) return null;
  const content = await readTextFile(selected);
  return { path: selected, content };
}

export async function saveMarkdown(defaultPath?: string, content?: string) {
  const target = await save({ defaultPath, filters: [{ name: 'Slides', extensions: ['md','mdx'] }] });
  if (!target) return null;
  await writeTextFile(target, content ?? '');
  return target;
}
