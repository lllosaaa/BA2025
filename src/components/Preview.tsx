// src/components/Preview.tsx
// ----------------------------------------------------
// Live Reveal.js preview using unified buildPresentationHtml.
// Fixes TypeScript errors, proper cleanups, strict props typing.
// ----------------------------------------------------

import React, { useEffect, useMemo, useRef, useState } from "react";
import { parseFrontmatter } from "../core/frontmatter";
import { markdownToHtml } from "../core/markdownPipeline";
import { mdxSectionToHtml } from "../core/mdxRuntime";
import { buildPresentationHtml } from "../core/presentationHtml";

import { readFile } from "@tauri-apps/plugin-fs";
import { extname } from "@tauri-apps/api/path";

// ----------------------------------------------------
// Types
// ----------------------------------------------------
interface PreviewProps {
  code: string;
  mode: "split" | "fullscreen";
  theme: string;
}

// ----------------------------------------------------
// Inline image converter
// ----------------------------------------------------
async function inlineImages(html: string, projectDir: string): Promise<string> {
  const imgRegex = /<img[^>]+src="([^"]+)"/g;
  let output = html;

  for (const match of html.matchAll(imgRegex)) {
    const path = match[1];
    if (path.startsWith("http")) continue;

    const full = `${projectDir}/${path}`;
    try {
      const bytes = await readFile(full);

      const bin = String.fromCharCode(...bytes);
      const base64 = btoa(bin);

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
    } catch (e) {
      console.error("Inline image failed:", full, e);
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
  if (!src) return [];
  const norm = src.replace(/\r\n/g, "\n").replace(/\n-{2,}\n/g, "\n---\n");
  return norm
    .split(/\n\s*---+\s*\n/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

// ----------------------------------------------------
// Component
// ----------------------------------------------------
export default function Preview({ code, mode, theme }: PreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeHtml, setIframeHtml] = useState("");

  const { data: fmData, content } = useMemo(() => parseFrontmatter(code), [code]);
  const effectiveTheme = fmData?.theme ?? theme;
  const isMDX = useMemo(() => looksLikeMdx(code), [code]);

  // ----------------------------------------------------
  // Build unified HTML (slides + Reveal wrapper)
  // ----------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    async function build() {
      if (!code.trim()) {
        setIframeHtml("");
        return;
      }

      const projectDir = (window as any).__TAURI_PROJECT_DIR__;
      const sections = splitSlides(content);

      try {
        let rendered = "";

        if (isMDX) {
          const chunks = await Promise.all(
            sections.map((sec) => mdxSectionToHtml(sec, {}))
          );
          rendered = chunks.map((c) => `<section>${c}</section>`).join("\n");
        } else {
          const chunks = await Promise.all(
            sections.map((p) => markdownToHtml(p))
          );
          rendered = chunks.map((c) => `<section>${c.html}</section>`).join("\n");
        }

        if (projectDir) {
          rendered = await inlineImages(rendered, projectDir);
        }

        const finalHtml = buildPresentationHtml(rendered, {
          title: fmData?.title ?? "Preview",
          theme: effectiveTheme,
          transition: fmData?.transition ?? "slide",
        });

        if (!cancelled) {
          setIframeHtml(finalHtml);
        }
      } catch (err) {
        console.error(err);
      }
    }

    build();

    return () => {
      cancelled = true;
    };
  }, [code, content, isMDX, effectiveTheme]);

  // ----------------------------------------------------
  // Write into iframe
  // ----------------------------------------------------
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    if (!iframeHtml.trim()) {
      const doc = iframe.contentDocument;
      if (doc) {
        doc.open();
        doc.write("<html><body style='background:#000'></body></html>");
        doc.close();
      }
      return;
    }

    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(iframeHtml);
    doc.close();
  }, [iframeHtml]);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        padding: mode === "split" ? "10px 0" : 0,
        overflow: "hidden",
      }}
    >
      <iframe
        ref={iframeRef}
        style={{
          width: "100%",
          height: "100%",
          border: "none",
          background: "#000",
        }}
      />
    </div>
  );
}
