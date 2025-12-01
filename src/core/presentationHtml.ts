// src/core/presentationHtml.ts
// --------------------------------------------------------------
// Unified HTML generator for Reveal.js presentations
// Used by:
//  - Live Preview
//  - PDF Export (Rust / DeckTape)
//  - HTML Export
//  - Thumbnails
// --------------------------------------------------------------

export interface BuildOptions {
  title?: string;
  theme?: string;
  transition?: string;
  width?: number;
  height?: number;
  slideNumber?: boolean;
  controls?: boolean;
  progress?: boolean;
  customCss?: string;
}

export function buildPresentationHtml(
  slidesHtml: string,
  opts: BuildOptions = {}
): string {
  const {
    title = "Presentation",
    theme = "moon",
    transition = "slide",
    width = 1280,
    height = 720,
    slideNumber = true,
    controls = true,
    progress = true,
    customCss = "",
  } = opts;

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>

  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/reset.css">
  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/reveal.css">
  <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/theme/${theme}.css">

  ${customCss ? `<style>${customCss}</style>` : ""}
  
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
      width: ${width},
      height: ${height},
      hash: true,
      slideNumber: ${slideNumber},
      controls: ${controls},
      progress: ${progress},
      transition: "${transition}",
      backgroundTransition: "fade"
    });
    
    requestAnimationFrame(() => {
      try {
        Reveal.sync();
        Reveal.layout();
        Reveal.slide(0);
      } catch (e) {
        console.error("Reveal sync error:", e);
      }
    });
  </script>
</body>
</html>`;
}
