// src/components/RevealFrame.tsx
// --------------------------------------------------------------
// Unified iframe renderer for Reveal.js documents.
// Handles:
//  - Writing full HTML into iframe
//  - Updating slide content via postMessage
//  - Full reload on theme/template/HTML changes
//  - Clean lifecycle management
// --------------------------------------------------------------

import { useEffect, useRef } from "react";

interface RevealFrameProps {
  html: string;               // Full Reveal HTML document
  slideHtml?: string;         // Optional slide update for thumbnails
  reloadKey?: number;         // Forces a full reload when changed
  className?: string;
}

export default function RevealFrame({ html, slideHtml, reloadKey, className }: RevealFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // --------------------------------------------------------------
  // Full HTML load into iframe
  // --------------------------------------------------------------
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const doc = iframe.contentDocument;
    if (!doc) return;

    doc.open();
    doc.write(html);
    doc.close();
  }, [html, reloadKey]);

  // --------------------------------------------------------------
  // Live slide update (thumbnails)
  // --------------------------------------------------------------
  useEffect(() => {
    if (!slideHtml) return;

    const win = iframeRef.current?.contentWindow;
    if (!win) return;

    win.postMessage(
      { name: "moonslide:update", newSlides: slideHtml },
      "*"
    );
  }, [slideHtml]);

  return (
    <iframe
      ref={iframeRef}
      className={className}
      style={{
        width: "100%",
        height: "100%",
        border: "none",
        background: "#000",
      }}
    />
  );
}
