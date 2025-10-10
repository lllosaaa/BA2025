// src/core/exportHtml.ts
import { toSlidesHtml } from "./markdown";

export function buildExportHtml(markdown: string, title = "Presentation"): string {
  const slidesHtml = toSlidesHtml(markdown).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>${title}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>

  <!-- Reveal.js from CDN -->
  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/reveal.css">
  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/theme/black.css" id="theme">
  <script src="https://unpkg.com/reveal.js/dist/reveal.js"></script>

  <style>
    body { background: #000; color: #fff; }
    .reveal section img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
  <div class="reveal">
    <div class="slides">
${slidesHtml}
    </div>
  </div>
  <script>
    Reveal.initialize({
      hash: true,
      controls: true,
      progress: true,
      slideNumber: true,
      center: true,
      transition: 'slide'
    });
  </script>
</body>
</html>`;
}
