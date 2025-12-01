// src/core/exportHtml.ts
// ----------------------------------------------------
// Export standalone HTML using unified buildPresentationHtml()
// ----------------------------------------------------

import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";
import { parseFrontmatter } from "./frontmatter";
import { markdownToSlidesHtml } from "./markdownEngine";
import { buildPresentationHtml } from "./htmlBuilder";

export async function buildExportHtml(markdown: string, title: string, theme: string) {
  const parsed = parseFrontmatter(markdown);
  const fm = parsed.data || {};

  const finalTitle = fm.title ?? title;
  const finalTheme = fm.theme ?? theme;

  const slidesHtml = (await markdownToSlidesHtml(parsed.content)).join("\n");

  return buildPresentationHtml(slidesHtml, {
    title: finalTitle,
    theme: finalTheme,
    transition: fm.transition ?? "slide",
  });
}

export async function exportHtml(markdown: string, title: string, theme: string, projectDir: string) {
  try {
    const fm = parseFrontmatter(markdown).data || {};
    const suggested = fm.title?.trim()
      ? `${fm.title.trim()}.html`
      : `${title}.html`;

    const out = await save({
      defaultPath: `${projectDir}/${suggested}`,
      title: "Export HTML Presentation",
      filters: [{ name: "HTML", extensions: ["html"] }],
    });

    if (!out) return null;

    const html = await buildExportHtml(markdown, title, theme);
    await writeTextFile(out, html);

    console.log("HTML exported:", out);
    return out;
  } catch (e) {
    console.error("Export HTML error:", e);
    return null;
  }
}
