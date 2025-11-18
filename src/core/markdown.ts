// src/core/markdown.ts
import { marked } from "marked";
import { parseFrontmatter } from "./frontmatter";

/**
 * Converts the markdown document into an array of Reveal.js <section> elements.
 * Horizontal separator:  ---  (on its own line)
 * Vertical separator:     --   (on its own line)
 * Removes frontmatter before processing.
 */
export function toSlidesHtml(markdown: string): string[] {
  // Remove frontmatter before splitting slides
  const content = parseFrontmatter(markdown).content;

  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const hSlides: string[] = [];
  let buf: string[] = [];

  const pushH = () => {
    if (buf.length) {
      hSlides.push(buf.join("\n").trim());
      buf = [];
    }
  };

  for (const line of lines) {
    if (/^\s*---+\s*$/.test(line)) {
      pushH();
      continue;
    }
    buf.push(line);
  }
  pushH();

  // Process vertical slides
  return hSlides.map((h) => {
    const vParts = h
      .split(/\n\s*--+\s*\n/g)
      .map((s) => s.trim())
      .filter(Boolean);

    if (vParts.length <= 1) {
      const html = marked.parse(h, { breaks: true }) as string;
      return `<section>${html}</section>`;
    }

    const inner = vParts
      .map(
        (part) =>
          `<section>${marked.parse(part, { breaks: true }) as string}</section>`
      )
      .join("");

    return `<section>${inner}</section>`;
  });
}
