// src/core/exportHtml.ts
// ----------------------------------------------------
// Builds and exports a standalone HTML presentation using Reveal.js.
// Prompts the user to choose the save location and file name.
// Supports dynamic theme selection for export.
// ----------------------------------------------------

import { toSlidesHtml } from "./markdown";
import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";

/**
 * Build a standalone HTML presentation from Markdown.
 * @param markdown - The Markdown source.
 * @param title - The presentation title.
 * @param theme - Reveal.js theme name (e.g. "black", "white", "moon").
 */
export function buildExportHtml(markdown: string, title: string, theme: string): string {
  const slidesHtml = toSlidesHtml(markdown);

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>${title}</title>

  <!-- Core Reveal.js styles -->
  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/reveal.css">

  <!-- Dynamic theme -->
  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/theme/${theme}.css" id="theme">

  <style>
    /* Ensure full-screen layout */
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
  </style>
</head>
<body>
  <div class="reveal">
    <div class="slides">
      ${slidesHtml}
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
  </script>
</body>
</html>`;
}

/**
 * Export the presentation to a standalone HTML file.
 * Opens a save dialog to let the user choose the location and filename.
 */
export async function exportHtml(markdown: string, title: string, theme: string) {
  try {
    // 1️⃣ Ask user where to save the file
    const filePath = await save({
      defaultPath: `${title}.html`,
      filters: [
        {
          name: "HTML files",
          extensions: ["html"],
        },
      ],
    });

    // User canceled the dialog
    if (!filePath) {
      console.log("❌ Export cancelled by user");
      return;
    }

    // 2️⃣ Build the HTML document
    const htmlContent = buildExportHtml(markdown, title, theme);

    // 3️⃣ Write the file to the chosen path
    await writeTextFile(filePath, htmlContent);

    console.log(`✅ HTML exported to: ${filePath}`);

    // 4️⃣ (Optional) Open the exported file automatically in default browser
    await open(filePath);
  } catch (err) {
    console.error("❌ Error exporting HTML:", err);
  }
}
