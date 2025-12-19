// src/core/markdownEngine.ts
// -------------------------------------------------------------
// Unified Markdown Engine
// -------------------------------------------------------------
// - Splits Markdown into slides
// - Detects custom slide layouts via <!-- .slide: data-layout="..." -->
// - Handles column separator (***)
// - Converts Markdown → HTML
// - Rewrites local images to project:// ONLY during preview
// -------------------------------------------------------------

/**
 * Returns true if we are exporting (HTML/PDF)
 */
function isExportMode(): boolean {
  return (window as any).__TAURI_EXPORT_MODE__ === true;
}

/**
 * Rewrite <img src> ONLY in preview mode
 */
function rewriteImageSources(html: string): string {
  if (isExportMode()) return html;

  const imgRegex = /<img([^>]*?)src="([^"]+)"([^>]*)>/g;

  return html.replace(imgRegex, (full, before, src, after) => {
    if (
      src.startsWith("http") ||
      src.startsWith("data:") ||
      src.startsWith("project://")
    ) {
      return full;
    }

    const cleaned = src.replace(/^\.\//, "");
    return `<img${before}src="project://${cleaned}"${after}>`;
  });
}

/**
 * -------------------------------------------------------------
 * Column split logic
 * -------------------------------------------------------------
 */
export function splitColumns(md: string): string[] {
  return md.split(/\n\*\*\*\n/); // split at line with ***
}

/**
 * -------------------------------------------------------------
 * Detect layout via comment:
 * <!-- .slide: data-layout="two-columns" -->
 * -------------------------------------------------------------
 */
function detectLayout(md: string): string | null {
  const layoutComment = md.match(
    /<!--\s*\.slide:\s*data-layout="([^"]+)"\s*-->/
  );
  return layoutComment ? layoutComment[1] : null;
}

/**
 * Extract presenter notes from a slide.
 * Looks for the first line starting with "Note:" and treats everything after as notes.
 */
function extractNotes(md: string): { body: string; notes: string | null } {
  const lines = md.split(/\r?\n/);
  const idx = lines.findIndex((l) => l.trim().toLowerCase().startsWith("note:"));

  if (idx === -1) {
    return { body: md, notes: null };
  }

  const body = lines.slice(0, idx).join("\n").trimEnd();
  const notesText = lines
    .slice(idx)
    .join("\n")
    .replace(/^note:\s*/i, "");

  return { body, notes: notesText.trim() ? notesText : null };
}

/**
 * Extract top-level title (# ...) and the remaining body for default slides.
 */
function splitDefaultTitle(md: string): { titleMd: string | null; bodyMd: string } {
  const lines = md.trimStart().split(/\r?\n/);
  let idx = 0;
  while (idx < lines.length && lines[idx].trim() === "") idx++;

  const first = lines[idx] || "";
  if (first.startsWith("# ")) {
    const titleMd = first;
    const bodyMd = lines.slice(idx + 1).join("\n").trimStart();
    return { titleMd, bodyMd };
  }

  return { titleMd: null, bodyMd: md.trimStart() };
}


import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import { visit } from "unist-util-visit";

/**
 * -------------------------------------------------------------
 * 1) Split Markdown into slides (--- / --)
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
 * 2) Markdown block → HTML
 * -------------------------------------------------------------
 */
export async function mdToHtml(md: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkBreaks)
    .use(remarkRehype)
    .use(() => (tree: any) => {
      // Add data-line-numbers to code blocks if missing to enable line numbers in Reveal Highlight
      visit(tree, "element", (node: any) => {
        if (node.tagName === "code" && node.properties) {
          const hasAttr =
            node.properties["data-line-numbers"] !== undefined ||
            node.properties["dataLineNumbers"] !== undefined;

          if (!hasAttr) {
            node.properties["data-line-numbers"] = "";
          }

          // Propagate to parent <pre> if present
          if (node.parent && node.parent.tagName === "pre") {
            const p = node.parent;
            if (!p.properties) p.properties = {};
            if (
              p.properties["data-line-numbers"] === undefined &&
              p.properties["dataLineNumbers"] === undefined
            ) {
              p.properties["data-line-numbers"] = "";
            }
          }
        }
      });
    })
    .use(rehypeStringify)
    .process(md);

  return rewriteImageSources(String(file.value));
}

/**
 * -------------------------------------------------------------
 * 3) Convert slide structure → HTML with layouts
 * -------------------------------------------------------------
 */
export async function convertSlidesToHtml(
  slides: string[][]
): Promise<Array<Array<{ html: string; layout: string | null }>>> {
  const out: Array<Array<{ html: string; layout: string | null }>> = [];

  for (const horizontal of slides) {
    const verticalHtml: Array<{ html: string; layout: string | null }> = [];

    for (const vertical of horizontal) {
      const { body, notes } = extractNotes(vertical);
      const noteHtml = notes ? await mdToHtml(notes) : null;
      const notePart = noteHtml ? `<aside class="notes">${noteHtml}</aside>` : "";

      const layout = detectLayout(body);

      // ---------------------------------------------------------
      // LAYOUT: TWO COLUMNS (title + two columns below)
      // ---------------------------------------------------------
      if (layout === "two-columns") {
        const parts = splitColumns(body);

        const leftRaw = parts[0] || "";
        const rightRaw = parts[1] || "";

        // --- ESTRAZIONE TITOLO ---
        const titleMatch = leftRaw.match(/^#\s+(.+)$/m);
        const title = titleMatch ? titleMatch[1].trim() : "";

        // Rimuovi la riga del titolo dalla colonna sinistra
        const leftBody = titleMatch
          ? leftRaw.replace(titleMatch[0], "").trim()
          : leftRaw;

        // Converti markdown → HTML
        const leftHtml = await mdToHtml(leftBody);
        const rightHtml = await mdToHtml(rightRaw);

        const html = `<div class="layout title">
    <div class="title-heading slot">${title}</div>
    <div class="title-content cols cols-2">
        <div class="slot">${leftHtml}</div>
        <div class="slot">${rightHtml}</div>
    </div>
</div>`;

        verticalHtml.push({ html: html + notePart, layout: "two-columns" });
        continue;
      }

      // ---------------------------------------------------------
      // LAYOUT: COLS-3 (three equal columns)
      // ---------------------------------------------------------
      if (layout === "cols-3") {
        const parts = splitColumns(body);
        const [c1, c2, c3] = await Promise.all([
          mdToHtml(parts[0] || ""),
          mdToHtml(parts[1] || ""),
          mdToHtml(parts[2] || ""),
        ]);

        const html = `<div class="layout cols-3">
  <div class="slot">${c1}</div>
  <div class="slot">${c2}</div>
  <div class="slot">${c3}</div>
</div>`;

        verticalHtml.push({ html: html + notePart, layout: "cols-3" });
        continue;
      }

      // ---------------------------------------------------------
      // LAYOUT: TITLE + 3 COLUMNS
      // ---------------------------------------------------------
      if (layout === "title-cols-3") {
        const parts = splitColumns(body);
        const titleMatch = (parts[0] || "").match(/^#\s+(.+)$/m);
        const title = titleMatch ? titleMatch[1].trim() : "";
        const intro = titleMatch
          ? (parts[0] || "").replace(titleMatch[0], "").trim()
          : parts[0] || "";

        const introHtml = await mdToHtml(intro);
        const cols = await Promise.all([
          mdToHtml(parts[1] || ""),
          mdToHtml(parts[2] || ""),
          mdToHtml(parts[3] || ""),
        ]);

        const html = `<div class="layout title-cols-3">
  <div class="title-heading slot">${title}</div>
  <div class="title-intro slot">${introHtml}</div>
  <div class="title-cols-3-grid">
    <div class="slot">${cols[0]}</div>
    <div class="slot">${cols[1]}</div>
    <div class="slot">${cols[2]}</div>
  </div>
</div>`;

        verticalHtml.push({ html: html + notePart, layout: "title-cols-3" });
        continue;
      }

      // ---------------------------------------------------------
      // LAYOUT: TITLE + GRID 2x2 (4 cards)
      // ---------------------------------------------------------
      if (layout === "title-grid-4") {
        const parts = splitColumns(body);
        const titleMatch = (parts[0] || "").match(/^#\s+(.+)$/m);
        const title = titleMatch ? titleMatch[1].trim() : "";
        const intro = titleMatch
          ? (parts[0] || "").replace(titleMatch[0], "").trim()
          : parts[0] || "";

        const introHtml = await mdToHtml(intro);
        const slots = await Promise.all([
          mdToHtml(parts[1] || ""),
          mdToHtml(parts[2] || ""),
          mdToHtml(parts[3] || ""),
          mdToHtml(parts[4] || ""),
        ]);

        const html = `<div class="layout title-grid-4">
  <div class="title-heading slot">${title}</div>
  <div class="title-intro slot">${introHtml}</div>
  <div class="title-grid-4-grid">
    <div class="slot">${slots[0]}</div>
    <div class="slot">${slots[1]}</div>
    <div class="slot">${slots[2]}</div>
    <div class="slot">${slots[3]}</div>
  </div>
</div>`;

        verticalHtml.push({ html: html + notePart, layout: "title-grid-4" });
        continue;
      }

      // ---------------------------------------------------------
      // LAYOUT: IMAGE FULL (hero image + caption)
      // ---------------------------------------------------------
      if (layout === "image-full") {
        const bodyHtml = await mdToHtml(body);
        const html = `<div class="layout image-full">${bodyHtml}</div>`;
        verticalHtml.push({ html: html + notePart, layout: "image-full" });
        continue;
      }

      // ---------------------------------------------------------
      // DEFAULT: normal slide
      // ---------------------------------------------------------
      const { titleMd, bodyMd } = splitDefaultTitle(body);
      const [titleHtml, bodyHtml] = await Promise.all([
        titleMd ? mdToHtml(titleMd) : Promise.resolve(""),
        mdToHtml(bodyMd),
      ]);

      const defaultHtml = `<div class="default-slide${
        titleMd ? " has-title" : ""
      }">${titleMd ? `<div class="default-title">${titleHtml}</div>` : ""}<div class="default-body">${bodyHtml}</div></div>`;

      verticalHtml.push({ html: defaultHtml + notePart, layout: null });
    }

    out.push(verticalHtml);
  }

  return out;
}

/**
 * -------------------------------------------------------------
 * 4) Markdown → Reveal <section> list
 * -------------------------------------------------------------
 */
export async function markdownToSlidesHtml(md: string): Promise<string[]> {
  const nested = await convertSlidesToHtml(splitSlides(md));
  const out: string[] = [];

  for (const group of nested) {
    if (group.length === 1) {
      const { html, layout } = group[0];
      const layoutAttr = layout ? ` data-layout="${layout}"` : "";
      out.push(`<section${layoutAttr}>${html}</section>`);
    } else {
      const sections = group
        .map(({ html, layout }) => {
          const layoutAttr = layout ? ` data-layout="${layout}"` : "";
          return `<section${layoutAttr}>${html}</section>`;
        })
        .join("\n");
      out.push(`<section>${sections}</section>`);
    }
  }

  return out;
}
