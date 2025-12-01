// src/core/htmlBuilder.ts
// ----------------------------------------------------
// Unified builder for:
//  - Full export HTML (standalone)
//  - Preview HTML (thumbnails + live preview)
// ----------------------------------------------------

import { parseFrontmatter } from "./frontmatter";

/**
 * Escape unsafe HTML characters.
 */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
      c
    ] as string)
  );
}

/**
 * ----------------------------------------------------
 *  Full Presentation HTML (used for export)
 * ----------------------------------------------------
 */
export function buildPresentationHtml(
  slidesHtml: string,
  opts: { title: string; theme: string; transition: string }
) {
  const { title, theme, transition } = opts;

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8"/>
    <title>${escapeHtml(title)}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>

    <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/reveal.css">
    <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/theme/${theme}.css">

    <style>
      /* Remove decorative pseudo-elements */
      .reveal blockquote::before,
      .reveal blockquote::after,
      .reveal .slides::before,
      .reveal .slides::after {
        content: none !important;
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
        transition: "${transition}"
      });
    </script>
  </body>
</html>`;
}

/**
 * ----------------------------------------------------
 *  Preview HTML for thumbnail / live preview
 * ----------------------------------------------------
 */
export function buildPreviewHtml(
  slideHtml: string,
  opts?: { title?: string; theme?: string }
) {
  const title = opts?.title ?? "Preview";

  const fm = parseFrontmatter(slideHtml).data || {};
  const theme = fm.theme ?? opts?.theme ?? "black";

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8"/>
    <title>${escapeHtml(title)}</title>
    <meta name="viewport" content="width=device-width,initial-scale=1.0"/>

    <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/reveal.css">
    <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/theme/${theme}.css">

    <style>
      html, body { margin:0; padding:0; background:#111; }
      .reveal { width:100%; height:100%; }
      .reveal .slides { aspect-ratio: 16 / 9; }

      /* Remove decorative quotation marks from themes */
      .reveal blockquote::before,
      .reveal blockquote::after,
      .reveal .slides::before,
      .reveal .slides::after {
        content: none !important;
      }
    </style>
  </head>

  <body>
    <div class="reveal">
      <div class="slides">${slideHtml || ""}</div>
    </div>

    <script src="https://unpkg.com/reveal.js/dist/reveal.js"></script>
    <script>${PREVIEW_SMALL_JS}</script>

    <script>
      (function init(){
        if (!window.Reveal) return;
        function safeInit() {
          try {
            Reveal.initialize({
              hash:false, controls:false, progress:false, keyboard:false,
              overview:false, touch:false, fragments:false, autoAnimate:false,
              autoSlide:false, transition:'none', slideNumber:false,
              autoPlayMedia:false, minScale:0.0
            });
          } catch(e) {}
        }
        if (document.readyState === 'complete' || document.readyState === 'interactive') {
          safeInit();
        } else {
          document.addEventListener('DOMContentLoaded', safeInit);
        }
      })();
    </script>
  </body>
</html>`;
}

// ----------------------------------------------------
// Lightweight Reveal config for thumbnails
// ----------------------------------------------------
const PREVIEW_SMALL_JS = `
var MOONSLIDE_ENV = 'preview-small';

const overrideConfig = {
  hash: false, controls: false, progress: false, history: false, keyboard: false,
  overview: false, touch: false, shuffle: false, fragments: false, autoAnimate: false,
  autoSlide: false, transition: 'none', slideNumber: false, autoPlayMedia: false, minScale: 0.0,
};

function enforceConfigOptions() {
  if (!window.Reveal) return;
  const revealInitialize = Reveal.initialize;
  const revealConfigure  = Reveal.configure;
  const alreadyInitialized = Reveal.isReady && Reveal.isReady();
  Object.assign(Reveal, {
    initialize(config, ...args) {
      return revealInitialize({ ...config, ...overrideConfig }, ...args).then(() => {
        if (!alreadyInitialized) enforceConfigOptions();
      });
    },
    configure(config, ...args) {
      return revealConfigure({ ...config, ...overrideConfig }, ...args);
    },
  });
}
enforceConfigOptions();
`;
