// src/components/Preview.tsx
// ----------------------------------------------------
// Live Reveal.js preview using unified RevealFrame.
// ----------------------------------------------------

import { useEffect, useMemo, useState } from "react";
import { parseFrontmatter } from "../core/frontmatter";
import { markdownToSlidesHtml } from "../core/markdownEngine";
import { mdxSectionToHtml } from "../core/mdxRuntime";
import { buildPresentationHtml } from "../core/htmlBuilder";
import RevealFrame from "./RevealFrame";
import { readFile } from "@tauri-apps/plugin-fs";
import { extname } from "@tauri-apps/api/path";

// ----------------------------------------------------
// Inline images
// ----------------------------------------------------
async function inlineImages(html: string, projectDir: string): Promise<string> {
  const imgRegex = /<img[^>]+src="([^"]+)"/g;
  let output = html;

  for (const match of html.matchAll(imgRegex)) {
    const path = match[1];
    if (path.startsWith("http")) continue;

    try {
      const full = `${projectDir}/${path}`;
      const bytes = await readFile(full);
      const base64 = btoa(String.fromCharCode(...bytes));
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
    } catch {
      console.warn("Failed to inline image:", path);
    }
  }

  return output;
}

function looksLikeMdx(src: string) {
  const hasJSX = /<\/?[A-Z][A-Za-z0-9]*\b/.test(src);
  const jsxInsideFence = /```[\s\S]*<\/?[A-Z]/.test(src);
  return hasJSX && !jsxInsideFence;
}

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
export default function Preview({ code, mode, theme }: { code: string; mode: "split" | "fullscreen"; theme: string }) {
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
      const projectDir = (window as any).__TAURI_PROJECT_DIR__;

      let rendered = "";

      if (isMDX) {
        const chunks = await Promise.all(sections.map((sec) => mdxSectionToHtml(sec, {})));
        rendered = chunks.map((c) => `<section>${c}</section>`).join("\n");
      } else {
        const chunks = await Promise.all(sections.map((p) => markdownToSlidesHtml(p)));
        rendered = chunks.flat().join("\n");
      }

      if (projectDir) {
        rendered = await inlineImages(rendered, projectDir);
      }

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
