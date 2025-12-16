// src/core/htmlBuilder.ts
// ----------------------------------------------------
// Unified builder for:
//  - Full export HTML (standalone)
//  - Preview HTML (thumbnails + live preview)
// ----------------------------------------------------

import { parseFrontmatter } from "./frontmatter";

const DEFAULT_REVEAL_VERSION = "5.0.2";

function resolveResourceUrl(path?: string | null): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;

  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("project://")
  ) {
    return trimmed;
  }

  const cleaned = trimmed.replace(/^\.?\//, "");
  return `project://${cleaned}`;
}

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
 * Shared layout CSS (used in preview + export)
 * ----------------------------------------------------
 */
const LAYOUT_CSS = `
/* General padding for all custom layouts */
.reveal section[data-layout] {
  padding: 1.5rem 3rem 2rem;
}

/* Hide presenter notes in slide view; visible only in speaker console */
.reveal aside.notes {
  display: none !important;
}

/* TITLE layout (one big title + two columns below) */
.reveal section[data-layout="two-columns"] .layout.title {
  padding: 1.5rem 3rem 2rem;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 1.5rem;
}

.reveal section[data-layout="two-columns"] .title-heading {
  font-size: 4rem;
  font-weight: 700;
  text-align: center;
  margin-bottom: 1rem;
}

.reveal section[data-layout="two-columns"] .title-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 3rem;
  align-items: start;
}

.reveal section[data-layout="two-columns"] .title-content .slot {
  font-size: 1.6rem;
  line-height: 1.5;
}

/* Ensure images fit nicely */
.reveal section[data-layout="two-columns"] .title-content .slot img {
  max-width: 100%;
  height: auto;
  display: block;
  margin: 1rem auto;
}

/* THREE COLUMNS (no main title) */
.reveal section[data-layout="cols-3"] .layout.cols-3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
  align-items: start;
}
.reveal section[data-layout="cols-3"] .slot {
  font-size: 1.2rem;
  line-height: 1.4;
}

/* TITLE + THREE COLUMNS */
.reveal section[data-layout="title-cols-3"] .layout.title-cols-3 {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.reveal section[data-layout="title-cols-3"] .title-heading {
  font-size: 3.5rem;
  font-weight: 700;
  text-align: center;
}
.reveal section[data-layout="title-cols-3"] .title-intro {
  text-align: center;
  font-size: 1.2rem;
  opacity: 0.9;
}
.reveal section[data-layout="title-cols-3"] .title-cols-3-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.8rem;
  align-items: start;
}
.reveal section[data-layout="title-cols-3"] .title-cols-3-grid .slot {
  font-size: 1.15rem;
  line-height: 1.5;
}

/* TITLE + GRID 2x2 */
.reveal section[data-layout="title-grid-4"] .layout.title-grid-4 {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.reveal section[data-layout="title-grid-4"] .title-heading {
  font-size: 3.5rem;
  font-weight: 700;
  text-align: center;
}
.reveal section[data-layout="title-grid-4"] .title-intro {
  text-align: center;
  font-size: 1.2rem;
  opacity: 0.9;
}
.reveal section[data-layout="title-grid-4"] .title-grid-4-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.4rem;
  align-items: start;
}
.reveal section[data-layout="title-grid-4"] .title-grid-4-grid .slot {
  padding: 0.6rem 0.8rem;
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 10px;
  background: rgba(255,255,255,0.02);
}

/* FULL IMAGE */
.reveal section[data-layout="image-full"] .layout.image-full {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  text-align: center;
}
.reveal section[data-layout="image-full"] .layout.image-full img {
  width: 100%;
  max-width: 100%;
  max-height: 70vh;
  object-fit: contain;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.35);
}
.reveal section[data-layout="image-full"] .layout.image-full p:last-child {
  margin: 0;
  font-size: 1rem;
  opacity: 0.8;
}
`;

/**
 * ----------------------------------------------------
 *  Full Presentation HTML (used for export)
 * ----------------------------------------------------
 */
export function buildPresentationHtml(
  slidesHtml: string,
  opts: {
    title: string;
    theme: string;
    transition: string;
    revealVersion?: string;
    customCss?: string;
    customJs?: string;
  }
) {
  const { title, theme, transition } = opts;
  const revealVersion = opts.revealVersion || DEFAULT_REVEAL_VERSION;
  const versionSegment = revealVersion ? `@${revealVersion}` : "";
  const revealRoot = `https://unpkg.com/reveal.js${versionSegment}`;
  const revealBase = `${revealRoot}/dist`;

  const customCssUrl = resolveResourceUrl(opts.customCss);
  const customJsUrl = resolveResourceUrl(opts.customJs);

  const customCssTag = customCssUrl
    ? `\n    <link rel="stylesheet" href="${customCssUrl}">`
    : "";
  const customJsTag = customJsUrl
    ? `\n    <script src="${customJsUrl}"></script>`
    : "";
  const notesPluginTag = `\n    <script src="${revealRoot}/plugin/notes/notes.js"></script>`;

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8"/>
    <title>${escapeHtml(title)}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>

    <link rel="stylesheet" href="${revealBase}/reveal.css">
    <link rel="stylesheet" href="${revealBase}/theme/${theme}.css">${customCssTag}

    <style>
      /* Layouts */
      ${LAYOUT_CSS}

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

    <script src="${revealBase}/reveal.js"></script>${notesPluginTag}${customJsTag}
    <script>
      Reveal.initialize({
        hash: true,
        transition: "${transition}",
        center: false,
        plugins: (typeof RevealNotes !== "undefined") ? [RevealNotes] : []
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
  opts?: { title?: string; theme?: string; revealVersion?: string; customCss?: string; customJs?: string }
) {
  const title = opts?.title ?? "Preview";

  const fm = parseFrontmatter(slideHtml).data || {};
  const theme = fm.theme ?? opts?.theme ?? "black";
  const revealVersion = opts?.revealVersion || DEFAULT_REVEAL_VERSION;
  const versionSegment = revealVersion ? `@${revealVersion}` : "";
  const revealRoot = `https://unpkg.com/reveal.js${versionSegment}`;
  const revealBase = `${revealRoot}/dist`;
  const customCssUrl = resolveResourceUrl(opts?.customCss);
  const customJsUrl = resolveResourceUrl(opts?.customJs);
  const customCssTag = customCssUrl
    ? `\n    <link rel="stylesheet" href="${customCssUrl}">`
    : "";
  const customJsTag = customJsUrl
    ? `\n    <script src="${customJsUrl}"></script>`
    : "";
  const notesPluginTag = `\n    <script src="${revealRoot}/plugin/notes/notes.js"></script>`;

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8"/>
    <title>${escapeHtml(title)}</title>
    <meta name="viewport" content="width=device-width,initial-scale=1.0"/>

    <link rel="stylesheet" href="${revealBase}/reveal.css">
    <link rel="stylesheet" href="${revealBase}/theme/${theme}.css">${customCssTag}

    <style>
      html, body { margin:0; padding:0; background:#111; }
      .reveal { width:100%; height:100%; }
      .reveal .slides { aspect-ratio: 16 / 9; }

      /* Layouts */
      ${LAYOUT_CSS}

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

    <script src="${revealBase}/reveal.js"></script>${notesPluginTag}${customJsTag}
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
              autoPlayMedia:false, minScale:0.0,
              plugins: (typeof RevealNotes !== "undefined") ? [RevealNotes] : []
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
  center: false,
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
