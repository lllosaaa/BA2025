// src/core/markdown.ts
// ----------------------------------------------------
// Converts Markdown into clean Reveal.js <section> blocks.
// Removes frontmatter, normalizes slide delimiters,
// prevents invalid nested <section> tags,
// cleans invisible characters, BOM, stray quotes,
// and guarantees that each slide is a valid <section>.
//
// This version fixes:
// - HTML export showing only the first slide
// - PDF export reading all slides correctly but HTML not
// - Browser converting <section>...</section> into text nodes
// ----------------------------------------------------

import { marked } from "marked";
import { parseFrontmatter } from "./frontmatter";

/**
 * Cleans an individual slide before converting to HTML.
 * Removes BOM, zero-width chars, stray quotes, whitespace-only blocks.
 * Does NOT remove valid markdown.
 */
function cleanSlide(input: string): string {
  return input
    .replace(/^\uFEFF/, "")                        // Remove UTF-8 BOM
    .replace(/^[\u200B\u200C\u200D]+/, "")         // Zero-width chars
    .replace(/^[\"']+$/, "")                       // Only quotes → drop
    .replace(/^[\"']+/g, "")                       // Leading quotes
    .replace(/^\s+$/, "")                          // Only whitespace → drop
    .trim();
}

/**
 * Removes ANY accidental HTML <section> tags inside markdown content.
 * This is required because marked.parse() may preserve unknown HTML.
 * Reveal.js does NOT allow nested sections unless vertical slides.
 */
function stripHtmlSections(markdown: string): string {
  return markdown.replace(/<\/?section[^>]*>/gi, "");
}

/**
 * Converts Markdown document into a valid array of Reveal.js <section> blocks.
 * Horizontal slide separator: ---
 * Vertical slide separator:   --
 * Frontmatter is removed before processing.
 */
export function toSlidesHtml(markdown: string): string[] {
  // Remove frontmatter
  const content = parseFrontmatter(markdown).content;

  // Normalize line endings
  const lines = content.replace(/\r\n/g, "\n").split("\n");

  const horizontalSlides: string[] = [];
  let buffer: string[] = [];

  function pushHorizontal() {
    if (buffer.length > 0) {
      const joined = buffer.join("\n");
      const cleaned = cleanSlide(joined);

      if (cleaned.length > 0) {
        horizontalSlides.push(cleaned);
      }

      buffer = [];
    }
  }

  // Split on horizontal separator ---
  for (const line of lines) {
    if (/^\s*---+\s*$/.test(line)) {
      pushHorizontal();
      continue;
    }
    buffer.push(line);
  }
  pushHorizontal();

  // Process each horizontal block for vertical slides
  return horizontalSlides.map((h) => {
    const verticalParts = h
      .split(/\n\s*--+\s*\n/g)
      .map((part) => cleanSlide(part))
      .filter(Boolean);

    // 1. Just one simple slide
    if (verticalParts.length <= 1) {
      const safeMarkdown = stripHtmlSections(cleanSlide(h));
      const html = marked.parse(safeMarkdown, { breaks: true }) as string;
      return `<section>${html}</section>`;
    }

    // 2. Vertical stack of slides
    const inner = verticalParts
      .map((part) => {
        const safePart = stripHtmlSections(part);
        const html = marked.parse(safePart, { breaks: true }) as string;
        return `<section>${html}</section>`;
      })
      .join("");

    return `<section>${inner}</section>`;
  });
}
