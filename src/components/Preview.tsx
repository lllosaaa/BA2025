// src/components/Preview.tsx
// ----------------------------------------------------
// Live Reveal.js preview using unified RevealFrame.
// NOW uses project:// protocol for images
// ----------------------------------------------------

import { useEffect, useMemo, useState } from "react";
import { parseFrontmatter } from "../core/frontmatter";
import { markdownToSlidesHtml } from "../core/markdownEngine";
import { mdxSectionToHtml } from "../core/mdxRuntime";
import { buildPresentationHtml } from "../core/htmlBuilder";
import RevealFrame from "./RevealFrame";
import type { ProjectMetadata } from "../core/project";

function coerceTitle(value: any, fallback: string): string {
  if (typeof value === "string") {
    const t = value.trim();
    if (t.length > 0) return t;
  }
  return fallback;
}

// ----------------------------------------------------
// MDX detection helper
// ----------------------------------------------------
function looksLikeMdx(src: string) {
  const hasJSX = /<\/?[A-Z][A-Za-z0-9]*\b/.test(src);
  const jsxInsideFence = /```[\s\S]*<\/?[A-Z]/.test(src);
  return hasJSX && !jsxInsideFence;
}

// ----------------------------------------------------
// Basic slide splitter
// ----------------------------------------------------
function splitSlides(src: string): string[] {
  const norm = src.replace(/\r\n/g, "\n").replace(/\n-{2,}\n/g, "\n---\n");
  return norm
    .split(/\n\s*---+\s*\n/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

// ----------------------------------------------------
// Component
// ----------------------------------------------------
export default function Preview({
  code,
  mode,
  theme,
  metadata,
}: {
  code: string;
  mode: "split" | "fullscreen";
  theme: string;
  metadata?: ProjectMetadata;
}) {
  const [iframeHtml, setIframeHtml] = useState("");

  const { data: fmData, content } = useMemo(() => parseFrontmatter(code), [code]);
  const effectiveTheme = metadata?.theme ?? fmData?.theme ?? theme;
  const effectiveTransition = metadata?.transition ?? fmData?.transition ?? "slide";
  const effectiveTitle = coerceTitle(fmData?.title, coerceTitle(metadata?.title, "Preview"));
  const isMDX = looksLikeMdx(code);

  useEffect(() => {
    let cancelled = false;

    async function build() {
      if (!code.trim()) {
        setIframeHtml("");
        return;
      }

      const sections = splitSlides(content);
      let rendered = "";

      // ---- MDX mode ----
      if (isMDX) {
        const chunks = await Promise.all(
          sections.map((sec) => mdxSectionToHtml(sec, {}))
        );
        rendered = chunks.map((c) => `<section>${c}</section>`).join("\n");
      }

      // ---- Markdown mode ----
      else {
        const chunks = await Promise.all(
          sections.map((p) => markdownToSlidesHtml(p))
        );
        rendered = chunks.flat().join("\n");
      }

      // No inlineImages needed anymore.

      const html = buildPresentationHtml(rendered, {
        title: effectiveTitle,
        theme: effectiveTheme,
        transition: effectiveTransition,
        revealVersion: metadata?.reveal_version,
        customCss: metadata?.custom_css,
        customJs: metadata?.custom_js,
      });

      if (!cancelled) setIframeHtml(html);
    }

    build();
    return () => {
      cancelled = true;
    };
  }, [code, content, isMDX, effectiveTheme, effectiveTransition, effectiveTitle, metadata]);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        padding: mode === "split" ? "10px 0" : 0,
        overflow: "hidden",
      }}
    >
      <RevealFrame html={iframeHtml} reloadKey={iframeHtml.length} />
    </div>
  );
}
