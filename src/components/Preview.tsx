// src/components/Preview.tsx
// ----------------------------------------------------
// Live Reveal.js preview using unified buildPresentationHtml.
// Fully compatible with new markdownEngine.ts
// ----------------------------------------------------

import { useEffect, useMemo, useRef, useState } from "react";
import { parseFrontmatter } from "../core/frontmatter";
import { markdownToSlidesHtml } from "../core/markdownEngine";
import { mdxSectionToHtml } from "../core/mdxRuntime";
import { buildPresentationHtml } from "../core/htmlBuilder";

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

// ----------------------------------------------------
// MDX detector
// ----------------------------------------------------
function looksLikeMdx(src: string) {
  const hasJSX = /<\/?[A-Z][A-Za-z0-9]*\b/.test(src);
  const jsxInsideFence = /```[\s\S]*<\/?[A-Z]/.test(src);
  return hasJSX && !jsxInsideFence;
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
  // Build HTML (slides + Reveal wrapper)
  // ----------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    async function build() {
      if (!code.trim()) {
        setIframeHtml("");
        return;
      }

      const projectDir = (window as any).__TAURI_PROJECT_DIR__;

      try {
        let rendered = "";

        if (isMDX) {
          // MDX → HTML for each top-level section
          const sections = content.split(/\n---+\n/g).map((s) => s.trim()).filter(Boolean);
          const chunks = await Promise.all(
            sections.map((sec) => mdxSectionToHtml(sec, {}))
          );
          rendered = chunks.map((c) => `<section>${c}</section>`).join("\n");
        } else {
          // NEW MARKDOWN ENGINE — complete pipeline:
          const htmlSlides = await markdownToSlidesHtml(content);

          // htmlSlides è già un array di <section>…</section>
          rendered = htmlSlides.join("\n");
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
  // Inject final HTML into iframe
  // ----------------------------------------------------
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(iframeHtml || "<html><body style='background:#000'></body></html>");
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
