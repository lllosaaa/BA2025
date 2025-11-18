// src/core/exportHtml.ts
// ----------------------------------------------------
// Builds and exports a standalone HTML presentation using Reveal.js.
// Now supports projectDir as default export location.
// ----------------------------------------------------

import { toSlidesHtml } from "./markdown";
import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";
import { parseFrontmatter } from "./frontmatter";

/**
 * Build full standalone HTML for export.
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
 * Export HTML file to projectDir by default.
 */
export async function exportHtml(
  markdown: string,
  title: string,
  theme: string,
  projectDir: string
) {
  try {
    const fm = parseFrontmatter(markdown).data || {};
    const suggestedName = fm.title?.trim()
      ? `${fm.title.trim()}.html`
      : `${title}.html`;

    const filePath = await save({
      defaultPath: `${projectDir}/${suggestedName}`,
      title: "Export HTML Presentation",
      filters: [
        { name: "HTML files", extensions: ["html"] },
        { name: "All files", extensions: ["*"] },
      ],
    });

    if (!filePath) {
      console.log("Export cancelled by user");
      return null;
    }

    const htmlContent = buildExportHtml(markdown, title, theme);
    await writeTextFile(filePath, htmlContent);

    console.log(`HTML exported to: ${filePath}`);
    return filePath;
  } catch (err) {
    console.error("Error exporting HTML:", err);
    return null;
  }
}
