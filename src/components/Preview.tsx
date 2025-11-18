// src/components/Preview.tsx
// ----------------------------------------------------
// Live Reveal.js preview component.
// Applies frontmatter settings before rendering slides.
// ----------------------------------------------------

import React, { useEffect, useMemo, useRef, useState } from "react";
import Reveal from "reveal.js";
import "reveal.js/dist/reveal.css";
import { markdownToHtml } from "../core/markdownPipeline";
import { mdxSectionToHtml } from "../core/mdxRuntime";
import { MDXProvider } from "@mdx-js/react";
import { parseFrontmatter } from "../core/frontmatter";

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

  // Extract frontmatter and determine effective theme
  const fm = useMemo(() => parseFrontmatter(code).data || {}, [code]);
  const effectiveTheme = fm.theme ?? theme;

  const isMDX = useMemo(() => looksLikeMdx(code), [code]);

  // Convert Markdown/MDX into HTML sections
  useEffect(() => {
    let cancelled = false;

    async function render() {
      if (!code.trim()) {
        setSlidesHtml("");
        return;
      }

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
          html = renderedParts.map((p) => `<section>${p.html}</section>`).join("\n");
        }
        if (!cancelled) setSlidesHtml(html);
      } catch (e) {
        const contentFallback = parseFrontmatter(code).content;
        const renderedParts = await Promise.all(
          splitSlides(contentFallback).map((p) => markdownToHtml(p))
        );
        if (!cancelled) {
          setSlidesHtml(
            renderedParts.map((p) => `<section>${p.html}</section>`).join("\n")
          );
        }
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [code, isMDX]);

  // Initialize Reveal.js and apply theme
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

    const revealRoot = hostRef.current.querySelector(".reveal");
    if (!revealRoot) return;

    if (mode === "split") revealRoot.classList.add("embedded");
    else revealRoot.classList.remove("embedded");

    const revealOptions =
      mode === "split"
        ? {
            embedded: true,
            hash: false,
            controls: false,
            progress: false,
            slideNumber: false,
            transition: "none" as const,
            viewDistance: 1,
            keyboard: false,
            overview: false,
            touch: false,
            fragments: false,
            autoAnimate: false,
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
        // @ts-ignore
        deckRef.current.destroy();
      } catch {}
    }

    // @ts-ignore
    deckRef.current = new Reveal(revealRoot);
    deckRef.current.initialize(revealOptions);
  }, [slidesHtml, mode, effectiveTheme]);

  // Dynamic scaling
  useEffect(() => {
    const pane = hostRef.current?.closest(".preview-pane") as HTMLElement;
    if (!pane) return;

    const updateScale = () => {
      const baseWidth = 1000;
      const available = pane.clientWidth;
      const scale = Math.min(available / baseWidth, 0.6);
      pane.style.setProperty("--scale", scale.toString());
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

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
