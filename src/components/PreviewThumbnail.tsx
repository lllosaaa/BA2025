// src/components/PreviewThumbnail.tsx
// ----------------------------------------------------
// Thumbnail iframe for a single slide.
// Reloads when the theme or template changes.
// The actual slide HTML is already cleaned by PreviewThumbnails.
// ----------------------------------------------------

import { useEffect, useRef, useState } from "react";

export default function PreviewThumbnail(props: {
  slideHtml: string;
  previewDocHtml: string;
  selected?: boolean;
  lastFullUpdate?: number;
  theme?: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [srcDoc, setSrcDoc] = useState(props.previewDocHtml);

  // Update slide content inside the iframe
  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.postMessage(
        { name: "moonslide:update", newSlides: props.slideHtml },
        "*"
      );
    }
  }, [props.slideHtml]);

  // Full reload when theme or forced update changes
  useEffect(() => {
    setSrcDoc(props.previewDocHtml);
  }, [props.lastFullUpdate, props.theme, props.previewDocHtml]);

  const className =
    "w-full aspect-[16/9] pointer-events-none min-w-0 rounded-lg " +
    (props.selected ? "outline outline-4 outline-emerald-500" : "p-1");

  return <iframe ref={iframeRef} tabIndex={-1} srcDoc={srcDoc} className={className} />;
}
