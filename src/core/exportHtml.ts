// src/core/exportHtml.ts
// ----------------------------------------------------
// Builds and exports a standalone HTML presentation using Reveal.js.
// ----------------------------------------------------

import { toSlidesHtml } from "./markdown";
import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";
import { parseFrontmatter } from "./frontmatter";

/**
 * Build a standalone HTML presentation from Markdown.
 * Frontmatter (title/theme) overrides the function parameters when present.
 */
export function buildExportHtml(markdown: string, title: string, theme: string): string {
  const parsed = parseFrontmatter(markdown);
  const fm = parsed.data || {};

  const finalTitle = fm.title ?? title;
  const finalTheme = fm.theme ?? theme;

  const slidesHtml = toSlidesHtml(parsed.content);

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>${finalTitle}</title>

  <!-- Correct Reveal.js stylesheet order -->
  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/reset.css">
  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/reveal.css">
  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/theme/${finalTheme}.css" id="theme">

  <style>
    html, body {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      background: #000;
      overflow: hidden;
    }
    .reveal {
      width: 100%;
      height: 100%;
    }

    /* Fix PDF quotes bug without breaking Reveal.js */
    .reveal blockquote::before,
    .reveal blockquote::after {
      content: none !important;
    }
  </style>
</head>

<body>
  <div class="reveal">
    <div class="slides">
      ${slidesHtml.join("\n")}
    </div>
  </div>

  <script src="https://unpkg.com/reveal.js/dist/reveal.js"></script>
  <script>
    Reveal.initialize({
      hash: true,
      slideNumber: true,
      transition: "slide",
      backgroundTransition: "fade",
      controls: true,
      progress: true
    });

    // Ensures all slides are rendered correctly
    document.addEventListener("DOMContentLoaded", () => {
      requestAnimationFrame(() => {
        try {
          Reveal.sync();
          Reveal.layout();
          Reveal.slide(0);
        } catch (e) {
          console.error("Reveal sync error:", e);
        }
      });
    });
  </script>
</body>
</html>`;
}

/**
 * Export the presentation to a standalone HTML file.
 */
export async function exportHtml(markdown: string, title: string, theme: string) {
  try {
    const fm = parseFrontmatter(markdown).data || {};
    const suggestedName = fm.title?.trim()
      ? `${fm.title.trim()}.html`
      : `${title}.html`;

    const filePath = await save({
      defaultPath: suggestedName,
      filters: [
        {
          name: "HTML files",
          extensions: ["html"],
        },
      ],
    });

    if (!filePath) {
      console.log("Export cancelled by user");
      return;
    }

    const htmlContent = buildExportHtml(markdown, title, theme);
    await writeTextFile(filePath, htmlContent);

    console.log(`HTML exported to: ${filePath}`);

    // Open the exported file
    await open(filePath);
  } catch (err) {
    console.error("Error exporting HTML:", err);
  }
}
