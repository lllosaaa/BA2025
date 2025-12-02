// src/core/markdownEngine.ts
// -------------------------------------------------------------
// Unified Markdown Engine
// - Splits Markdown into slides
// - Converts Markdown → HTML
// - Rewrites <img src="..."> to project:// ONLY during preview
//   NOT during export (avoids broken HTML/PDF)
// -------------------------------------------------------------

/**
 * Returns true if we are exporting (HTML or PDF)
 * In export mode we MUST NOT rewrite images to project://
 */
function isExportMode(): boolean {
  return (window as any).__TAURI_EXPORT_MODE__ === true;
}

/**
 * -------------------------------------------------------------
 * Helper: rewrite image URLs in HTML → project://...
 * Used ONLY during preview (never during export)
 * -------------------------------------------------------------
 */
function rewriteImageSources(html: string): string {
  // If exporting → DO NOT TOUCH ANYTHING
  if (isExportMode()) return html;

  const imgRegex = /<img([^>]*?)src="([^"]+)"([^>]*)>/g;

  return html.replace(imgRegex, (full, before, src, after) => {
    // Skip rewriting:
    if (
      src.startsWith("http://") ||
      src.startsWith("https://") ||
      src.startsWith("data:") ||
      src.startsWith("project://")
    ) {
      return full;
    }

    // Only rewrite relative paths
    const cleaned = src.replace(/^\.\//, "");
    const rewritten = `project://${cleaned}`;

    return `<img${before}src="${rewritten}"${after}>`;
  });
}

import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";

/**
 * -------------------------------------------------------------
 * 1) Split raw markdown into slides
 * -------------------------------------------------------------
 */
export function splitSlides(md: string): string[][] {
  const lines = md.split(/\r?\n/);
  const slides: string[][] = [];
  let currentH: string[] = [];
  let currentV: string[] = [];

  function pushVertical() {
    if (currentV.length > 0) {
      currentH.push(currentV.join("\n"));
      currentV = [];
    }
  }

  function pushHorizontal() {
    pushVertical();
    if (currentH.length > 0) {
      slides.push([...currentH]);
      currentH = [];
    }
  }

  for (const line of lines) {
    if (line.trim() === "---") {
      pushHorizontal();
    } else if (line.trim() === "--") {
      pushVertical();
    } else {
      currentV.push(line);
    }
  }

  pushHorizontal();
  return slides;
}

/**
 * -------------------------------------------------------------
 * 2) Convert a single Markdown block to HTML
 * -------------------------------------------------------------
 */
export async function mdToHtml(md: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkBreaks)
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(md);

  let html = String(file.value);

  // Apply project:// rewrite ONLY during preview
  html = rewriteImageSources(html);

  return html;
}

/**
 * -------------------------------------------------------------
 * 3) Convert all slides to HTML (structured)
 * -------------------------------------------------------------
 */
export async function convertSlidesToHtml(slides: string[][]): Promise<string[][]> {
  const out: string[][] = [];

  for (const horizontal of slides) {
    const verticalHtml: string[] = [];

    for (const vertical of horizontal) {
      const html = await mdToHtml(vertical);
      verticalHtml.push(html);
    }

    out.push(verticalHtml);
  }

  return out;
}

/**
 * -------------------------------------------------------------
 * 4) High-level helper:
 *    Input: Raw markdown
 *    Output: Array of HTML slide sections
 * -------------------------------------------------------------
 */
export async function markdownToSlidesHtml(md: string): Promise<string[]> {
  const split = splitSlides(md);
  const htmlNested = await convertSlidesToHtml(split);

  // Flatten into <section> wrappers
  const final: string[] = [];
  for (const group of htmlNested) {
    if (group.length === 1) {
      final.push(`<section>${group[0]}</section>`);
    } else {
      const inner = group.map((v) => `<section>${v}</section>`).join("\n");
      final.push(`<section>${inner}</section>`);
    }
  }

  return final;
}
