// src/core/exportHtml.ts
// ----------------------------------------------------
// Export standalone HTML using unified buildPresentationHtml()
// Ensures images use NORMAL paths (no project://) during export.
// ----------------------------------------------------

import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";
import { parseFrontmatter } from "./frontmatter";
import { markdownToSlidesHtml } from "./markdownEngine";
import { buildPresentationHtml } from "./htmlBuilder";
import { ProjectMetadata } from "./project";

const DEFAULT_REVEAL_VERSION = "5.0.2";

function coerceTitle(value: any, fallback: string): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length > 0) return trimmed;
  }
  return fallback;
}

/**
 * Temporarily enable/disable export mode.
 * This tells markdownEngine.ts NOT to rewrite images to project://
 */
function setExportMode(on: boolean) {
  (window as any).__TAURI_EXPORT_MODE__ = on;
}

export async function buildExportHtml(
  markdown: string,
  title: string,
  theme: string,
  metadata?: ProjectMetadata
) {
  // Enable export mode → NO project://
  setExportMode(true);

  const parsed = parseFrontmatter(markdown);
  const fm = parsed.data || {};

  const finalTitle = coerceTitle(fm.title, coerceTitle(metadata?.title, title));
  const finalTheme = metadata?.theme ?? fm.theme ?? theme;
  const finalTransition = metadata?.transition ?? fm.transition ?? "slide";
  const revealVersion = metadata?.reveal_version || DEFAULT_REVEAL_VERSION;

  const slidesHtml = (await markdownToSlidesHtml(parsed.content)).join("\n");

  const html = buildPresentationHtml(slidesHtml, {
    title: finalTitle,
    theme: finalTheme,
    transition: finalTransition,
    revealVersion,
    customCss: metadata?.custom_css,
    customJs: metadata?.custom_js,
  });

  // Reset export mode
  setExportMode(false);

  return html;
}

export async function exportHtml(
  markdown: string,
  title: string,
  theme: string,
  metadata: ProjectMetadata,
  projectDir: string
) {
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

    // Enable export mode
    setExportMode(true);

    // Build the export HTML (NO project://)
    const html = await buildExportHtml(markdown, title, theme, metadata);

    // Reset
    setExportMode(false);

    await writeTextFile(out, html);

    console.log("HTML exported:", out);
    return out;
  } catch (e) {
    console.error("Export HTML error:", e);

    // Make sure flag is reset even if there is an error
    setExportMode(false);

    return null;
  }
}
