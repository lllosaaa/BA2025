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
}: {
  code: string;
  mode: "split" | "fullscreen";
  theme: string;
}) {
  const [iframeHtml, setIframeHtml] = useState("");

  const { data: fmData, content } = useMemo(() => parseFrontmatter(code), [code]);
  const effectiveTheme = fmData?.theme ?? theme;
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
        title: fmData?.title ?? "Preview",
        theme: effectiveTheme,
        transition: fmData?.transition ?? "slide",
      });

      if (!cancelled) setIframeHtml(html);
    }

    build();
    return () => {
      cancelled = true;
    };
  }, [code, content, isMDX, effectiveTheme]);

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
