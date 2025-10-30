import { useState, useCallback, useRef, useMemo } from "react";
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
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<boolean>(false);
  const thumbRef = useRef<PreviewThumbnailsRef>(null);

  // save HTML for export
  const htmlExport = useMemo(() => buildExportHtml(code, "Presentazione"), [code]);

  const exportHtml = useCallback(() => {
    const blob = new Blob([htmlExport], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "presentation.html";
    a.click();
    URL.revokeObjectURL(url);
  }, [htmlExport]);

  const exportPdf = useCallback(async () => {
    try {
      setIsExporting(true);
      const result = await invoke<string>("export_pdf", {
        htmlcontent: htmlExport,  // use the htmlExport variable
        title: "Presentazione",
      });
      alert(`✅ PDF exported successfully:\n${result}`);
    } catch (err) {
      alert(`❌ Error exporting PDF:\n${err}`);
    } finally {
      setIsExporting(false);
    }
  }, [htmlExport]);

  const reloadAllThumbnails = useCallback(() => setForceReloadKey(Date.now()), []);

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
      {isExporting && (
        <div className="loading-overlay">
          <div className="loading-box">
            <div className="spinner" />
            <p>Esportazione PDF in corso…</p>
          </div>
        </div>
      )}

      <div className="topbar">
        <div className="left"><strong>Presenter</strong></div>
        <div className="center">
          <button className={tab === "edit+thumbs" ? "active" : ""} onClick={() => setTab("edit+thumbs")}>Editor + Miniature</button>
          <button className={tab === "editor" ? "active" : ""} onClick={() => setTab("editor")}>Editor</button>
          <button className={tab === "preview" ? "active" : ""} onClick={() => setTab("preview")}>Preview</button>
        </div>
        <div className="right">
          {tab !== "preview" && (
            <>
              <button onClick={reloadAllThumbnails}>↻ Ricarica</button>
              <button onClick={exportHtml}>⬇️ Esporta HTML</button>
              <button onClick={exportPdf} disabled={isExporting}>
                {isExporting ? "🖨️ Esportazione…" : "🖨️ Esporta PDF"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="content">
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

            <section className="pane thumbnails-pane" style={{ width: `${100 - leftWidth}%` }}>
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

        {tab === "preview" && (
          <section className="pane preview-pane fullscreen">
            <Preview code={code} mode="preview" />
          </section>
        )}
      </div>
    </div>
  );
}
