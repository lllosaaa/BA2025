// src/core/exportHtml.ts
// ----------------------------------------------------
// Builds a standalone HTML presentation using Reveal.js.
// Supports dynamic theme selection for export.
// ----------------------------------------------------

import { toSlidesHtml } from "./markdown";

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
