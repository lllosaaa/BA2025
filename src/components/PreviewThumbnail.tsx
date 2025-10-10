// src/components/PreviewThumbnail.tsx
import { useEffect, useRef, useState } from 'react';

export default function PreviewThumbnail(props: {
  slideHtml: string;            // <section>...</section> della singola slide
  previewDocHtml: string;       // documento completo (buildPreviewHtmlForSlide)
  selected?: boolean;
  lastFullUpdate?: number;      // bumpa quando cambi tema/template o vuoi ricaricare tutto l'iframe
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [srcDoc, setSrcDoc] = useState(props.previewDocHtml);

  // Aggiorna SOLO il DOM interno via postMessage quando cambia il contenuto della slide
  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.postMessage({ name: 'moonslide:update', newSlides: props.slideHtml }, '*');
    }
  }, [props.slideHtml]);

  // Aggiorna lo srcDoc (reload completo) quando forced
  useEffect(() => {
    setSrcDoc(props.previewDocHtml);
  }, [props.lastFullUpdate]);

  const className =
    'w-full aspect-[16/9] pointer-events-none min-w-0 rounded-lg ' +
    (props.selected ? 'outline outline-4 outline-emerald-500' : 'p-1');

  return <iframe ref={iframeRef} tabIndex={-1} srcDoc={srcDoc} className={className} />;
}
