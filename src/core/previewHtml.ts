// src/core/previewHtml.ts
// ----------------------------------------------------
// Builds preview HTML for thumbnail iframes.
// Includes Reveal.js via CDN and supports dynamic theme selection.
// Removes decorative pseudo-elements that pollute thumbnails and DeckTape output.
// ----------------------------------------------------

import { parseFrontmatter } from "./frontmatter";

export function buildPreviewHtmlForSlide(
  slideHtml: string,
  opts?: { title?: string; theme?: string }
) {
  const title = opts?.title ?? "Preview";

  const fm = parseFrontmatter(slideHtml).data || {};
  const finalTheme = fm.theme ?? opts?.theme ?? "black";

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8"/>
    <title>${escapeHtml(title)}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>

    <link rel="preconnect" href="https://unpkg.com">
    <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/reveal.css">
    <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/theme/${finalTheme}.css" id="theme">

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

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
  );
}

// ----------------------------------------------------
// Lightweight reveal configuration for thumbnails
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

window.addEventListener('message', event => {
  if (event.data && event.data.name === 'moonslide:update') {
    updatePreview(event.data.newSlides);
  }
});

function updatePreview(newSlides) {
  var slidesContainer = document.querySelector('.reveal>.slides');
  var parsed = createSlideContents(newSlides || '');
  removeAllChildren(slidesContainer);
  slidesContainer.appendChild(parsed);
  performWithDisabledLayout(function() {
    try { Reveal.configure({}); } catch(e){}
  });
  runAllPlugins();
  try { Reveal.configure({}); } catch(e){}
}

function performWithDisabledLayout(action) {
  try {
    var config = Reveal.getConfig();
    var prev = config.disableLayout;
    config.disableLayout = true;
    action();
    config.disableLayout = prev;
  } catch(e) {}
}

function runAllPlugins() {
  try {
    var plugins = Reveal.getPlugins ? Object.values(Reveal.getPlugins()) : [];
    plugins.forEach(function(p){ if (p && p.init) p.init(Reveal); });
  } catch(e) {}
}

function removeAllChildren(el) { while (el && el.firstChild) el.firstChild.remove(); }

function createSlideContents(htmlString) {
  var template = document.createElement('template');
  template.innerHTML = htmlString;
  return template.content;
}
`;
