// src/core/markdown.ts
import { marked } from "marked";

/**
 * Converte il documento markdown in un array di sezioni HTML Reveal.
 * Separatore orizzontale:  ---  (su riga singola)
 * Separatore verticale:     --   (su riga singola)
 * Restituisce stringhe <section>...</section> pronte per Reveal.
 */
export function toSlidesHtml(markdown: string): string[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const hSlides: string[] = [];
  let buf: string[] = [];

  const pushH = () => {
    if (buf.length) {
      hSlides.push(buf.join("\n").trim());
      buf = [];
    }
  };

  for (const line of lines) {
    if (/^\s*---+\s*$/.test(line)) { pushH(); continue; }
    buf.push(line);
  }
  pushH();

  // Ogni hSlide può avere subslide verticali separate da -- su riga singola
  return hSlides.map((h) => {
    const vParts = h.split(/\n\s*--+\s*\n/g).map(s => s.trim()).filter(Boolean);

    if (vParts.length <= 1) {
      const html = marked.parse(h, { breaks: true }) as string;
      return `<section>${html}</section>`;
    }

    const inner = vParts
      .map((part) => `<section>${marked.parse(part, { breaks: true }) as string}</section>`)
      .join("");
    return `<section>${inner}</section>`;
  });
}
