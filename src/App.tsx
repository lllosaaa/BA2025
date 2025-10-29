import { useState, useCallback, useRef } from "react";
import PreviewThumbnails, { PreviewThumbnailsRef } from "./components/PreviewThumbnails";
import Preview from "./components/Preview";
import { buildExportHtml } from "./core/exportHtml";
import "./styles.css";
import { invoke } from "@tauri-apps/api/core";

export default function App() {
  const [code, setCode] = useState<string>(
    `# Presentazione
## Slide 1

Informazioni e contenuto per la prima slide.
--
this is a subslide

---
# Seconda pagina
## Slide 2

Informazioni e contenuto per la seconda slide.

---

# Terza pagina
## Slide 3

Informazioni e contenuto per la terza slide.

---

# Quarta pagina
## Slide 4

Informazioni e contenuto per l'ultima slide.
`
  );

  const [tab, setTab] = useState<"edit+thumbs" | "editor" | "preview">("edit+thumbs");
  const [leftWidth, setLeftWidth] = useState<number>(64);
  const [forceReloadKey, setForceReloadKey] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false); // 🆕 loading state

  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<boolean>(false);
  const thumbRef = useRef<PreviewThumbnailsRef>(null);

  // 🔹 Esportazione HTML
  const exportHtml = useCallback(() => {
    const html = buildExportHtml(code, "Presentation");
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "presentation.html";
    a.click();
    URL.revokeObjectURL(url);
  }, [code]);

  // 🖨️ Esportazione PDF tramite Tauri
  const exportPdf = useCallback(async () => {
    const html = buildExportHtml(code, "presentation");
    try {
      setIsExporting(true);
      const result = await invoke<string>("export_pdf", {
        htmlcontent: html,
        title: "Presentation",
      });
      alert(`✅ PDF exported successfully:\n${result}`);
    } catch (err) {
      alert(`❌ Error exporting PDF:\n${err}`);
    } finally {
      setIsExporting(false);
    }
  }, [code]);

  // 🔁 Ricarica miniature
  const reloadAllThumbnails = useCallback(() => setForceReloadKey(Date.now()), []);

  // 🔸 Gestione del ridimensionamento editor/preview
  const startDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    let pct = ((e.clientX - rect.left) / rect.width) * 100;
    pct = Math.max(30, Math.min(80, pct));
    setLeftWidth(pct);
  }, []);

  const endDrag = useCallback(() => (draggingRef.current = false), []);

  return (
    <div className="app">
      {/* 🔵 Overlay di caricamento */}
      {isExporting && (
        <div className="loading-overlay">
          <div className="loading-box">
            <div className="spinner" />
            <p>Exporting pdf...</p>
          </div>
        </div>
      )}

      {/* 🔹 Barra superiore */}
      <div className="topbar">
        <div className="left">
          <strong>Presenter</strong>
        </div>

        <div className="center">
          <button
            className={tab === "edit+thumbs" ? "active" : ""}
            onClick={() => setTab("edit+thumbs")}
          >
            Editor + Miniature
          </button>
          <button
            className={tab === "editor" ? "active" : ""}
            onClick={() => setTab("editor")}
          >
            Editor
          </button>
          <button
            className={tab === "preview" ? "active" : ""}
            onClick={() => setTab("preview")}
          >
            Preview
          </button>
        </div>

        <div className="right">
          {tab !== "preview" && (
            <>
              <button onClick={reloadAllThumbnails}>↻ Ricarica</button>
              <button onClick={exportHtml}>⬇️ Export HTML</button>
              <button onClick={exportPdf} disabled={isExporting}>
                {isExporting ? "🖨️ Exporting..." : "🖨️ Export PDF"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* 🔸 Contenuto principale */}
      <div className="content">
        {/* 🧩 Editor + Miniature con divider */}
        {tab === "edit+thumbs" && (
          <div
            className="split-container"
            ref={containerRef}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
          >
            <section className="pane editor-pane" style={{ width: `${leftWidth}%` }}>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="editor-textarea"
                spellCheck={false}
              />
            </section>

            <div className="resizer" onPointerDown={startDrag} />

            <section
              className="pane thumbnails-pane"
              style={{ width: `${100 - leftWidth}%` }}
            >
              <div className="pane-body">
                <PreviewThumbnails
                  ref={thumbRef}
                  code={code}
                  title="Anteprima"
                  forceReloadKey={forceReloadKey}
                />
              </div>
            </section>
          </div>
        )}

        {/* ✏️ Solo editor */}
        {tab === "editor" && (
          <section className="pane editor-pane fullscreen">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="editor-textarea"
              spellCheck={false}
            />
          </section>
        )}

        {/* 🖥️ Preview full screen */}
        {tab === "preview" && (
          <section className="pane preview-pane fullscreen">
            <Preview code={code} mode="preview" />
          </section>
        )}
      </div>
    </div>
  );
}
