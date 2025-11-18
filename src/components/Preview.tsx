// src/components/Preview.tsx
// ----------------------------------------------------
// Live Reveal.js preview component.
// Applies frontmatter settings before rendering slides.
// Adds inline base64 support for local images.
// ----------------------------------------------------

import React, { useEffect, useMemo, useRef, useState } from "react";
import Reveal from "reveal.js";
import "reveal.js/dist/reveal.css";
import { markdownToHtml } from "../core/markdownPipeline";
import { mdxSectionToHtml } from "../core/mdxRuntime";
import { MDXProvider } from "@mdx-js/react";
import { parseFrontmatter } from "../core/frontmatter";

import { readFile } from "@tauri-apps/plugin-fs";
import { extname } from "@tauri-apps/api/path";

// ----------------------------------------------
// Convert <img src="images/foo.png"> to base64
// ----------------------------------------------
async function inlineImages(html: string, projectDir: string): Promise<string> {
  const imgRegex = /<img[^>]+src="([^"]+)"/g;
  let output = html;

  for (const match of html.matchAll(imgRegex)) {
    const path = match[1];

    if (path.startsWith("http")) continue;

    const fullPath = `${projectDir}/${path}`;
    try {
      const bytes = await readFile(fullPath);

      let binary = "";
      bytes.forEach((b) => (binary += String.fromCharCode(b)));
      const base64 = btoa(binary);

      const ext = (await extname(path)).toLowerCase();
      const mime =
        ext === ".jpg" || ext === ".jpeg"
          ? "image/jpeg"
          : ext === ".gif"
          ? "image/gif"
          : ext === ".webp"
          ? "image/webp"
          : "image/png";

      output = output.replace(path, `data:${mime};base64,${base64}`);
    } catch (err) {
      console.error("Inline image failed:", fullPath, err);
    }
  }

  return output;
}

const MDXComponents = {
  MyBox: (p: React.PropsWithChildren) => (
    <div style={{ padding: 12, border: "1px solid #444", borderRadius: 12 }}>
      {p.children}
    </div>
  ),
};

function looksLikeMdx(src: string) {
  const hasJSX = /<\/?[A-Z][A-Za-z0-9]*\b/.test(src);
  const jsxInsideFence = /```[\s\S]*<\/?[A-Z]/.test(src);
  return hasJSX && !jsxInsideFence;
}

function splitSlides(src: string): string[] {
  if (!src) return [];
  const normalized = src.replace(/\r\n/g, "\n").replace(/\n-{2,}\n/g, "\n---\n");
  return normalized
    .split(/\n\s*---+\s*\n/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function Preview({
  code,
  mode,
  theme,
}: {
  code: string;
  mode: string;
  theme: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<Reveal.Api | null>(null);
  const [slidesHtml, setSlidesHtml] = useState<string>("");

  const fm = useMemo(() => parseFrontmatter(code).data || {}, [code]);
  const effectiveTheme = fm.theme ?? theme;

  const isMDX = useMemo(() => looksLikeMdx(code), [code]);

  // ----------------------------------------------------
  // Convert Markdown/MDX into HTML + inline images
  // ----------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    async function render() {
      if (!code.trim()) {
        setSlidesHtml("");
        return;
      }

      const projectDir = (window as any).__TAURI_PROJECT_DIR__;

      const content = parseFrontmatter(code).content;
      const sections = splitSlides(content);

      try {
        let html = "";
        if (isMDX) {
          const rendered = await Promise.all(
            sections.map((sec) => mdxSectionToHtml(sec, MDXComponents))
          );
          html = rendered.map((chunk) => `<section>${chunk}</section>`).join("\n");
        } else {
          const renderedParts = await Promise.all(
            sections.map((p) => markdownToHtml(p))
          );
          html = renderedParts
            .map((p) => `<section>${p.html}</section>`)
            .join("\n");
        }

        if (projectDir) {
          html = await inlineImages(html, projectDir);
        }

        if (!cancelled) setSlidesHtml(html);
      } catch (e) {
        console.error(e);
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [code, isMDX]);

  // ----------------------------------------------------
  // Render Reveal.js deck
  // ----------------------------------------------------
  useEffect(() => {
    if (!hostRef.current) return;

    if (!slidesHtml.trim()) {
      hostRef.current.innerHTML = `
        <div class="reveal"><div class="slides">
        <section><p style="color:#888;text-align:center;margin-top:2em">
            Write some content to see the preview…
        </p></section>
        </div></div>`;
      return;
    }

    hostRef.current.innerHTML = `
      <link rel="stylesheet" href="https://unpkg.com/reveal.js/dist/theme/${effectiveTheme}.css">
      <style>
        html, body, .reveal {
          width: 100%;
          height: 100%;
          margin: 0;
          background: var(--r-background-color, transparent);
          color: var(--r-main-color, #fff);
        }
      </style>
      <div class="reveal">
        <div class="slides">${slidesHtml}</div>
      </div>`;

    const root = hostRef.current.querySelector(".reveal");

    const revealOptions =
      mode === "split"
        ? {
            embedded: true,
            hash: false,
            controls: false,
            progress: false,
            slideNumber: false,
          }
        : {
            embedded: false,
            hash: true,
            controls: true,
            progress: true,
            slideNumber: true,
          };

    if (deckRef.current) {
      try {
        deckRef.current.destroy();
      } catch {}
    }

    deckRef.current = new Reveal(root as any);
    deckRef.current.initialize(revealOptions);
  }, [slidesHtml, mode, effectiveTheme]);

  return (
    <MDXProvider components={MDXComponents}>
      <div
        ref={hostRef}
        className="reveal-host"
        style={{
          height: "100%",
          width: "100%",
          overflowY: "auto",
          padding: mode === "split" ? "10px 0" : 0,
          display: "flex",
          justifyContent: "center",
        }}
      />
    </MDXProvider>
  );
}
