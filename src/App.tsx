import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import PreviewThumbnails, { PreviewThumbnailsRef } from "./components/PreviewThumbnails";
import Preview from "./components/Preview";
import { buildExportHtml } from "./core/exportHtml";
import "./styles.css";
import { invoke } from "@tauri-apps/api/core";
import MonacoEditor from "./components/MonacoEditor";

// --- Custom hook: debounce a value (to avoid excessive re-rendering)
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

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

Informazioni e contenuto per l'ultima slide.`
  );

  const [tab, setTab] = useState<"edit+thumbs" | "editor" | "preview">("edit+thumbs");
  const [leftWidth, setLeftWidth] = useState<number>(60);
  const [forceReloadKey, setForceReloadKey] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<PreviewThumbnailsRef>(null);

  // Debounced markdown content for live rendering
  const debouncedCode = useDebouncedValue(code, 300);

  // Build HTML for export from the debounced code
  const htmlExport = useMemo(() => buildExportHtml(debouncedCode, "Presentazione"), [debouncedCode]);

  // --- Export handlers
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
        htmlcontent: htmlExport,
        title: "Presentazione",
      });
      alert(`✅ PDF exported successfully:\n${result}`);
    } catch (err) {
      alert(`❌ Error exporting PDF:\n${err}`);
    } finally {
      setIsExporting(false);
    }
  }, [htmlExport]);

  // --- Handle split drag
  const startDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    let pct = ((e.clientX - rect.left) / rect.width) * 100;
    pct = Math.max(25, Math.min(75, pct));
    setLeftWidth(pct);
  }, [isDragging]);

  const endDrag = useCallback(() => setIsDragging(false), []);

  // --- Auto-refresh thumbnails after user stops typing (with small delay)
  useEffect(() => {
    if (tab !== "edit+thumbs") return;
    const delay = 800; // ms after user stops typing
    const timer = setTimeout(() => setForceReloadKey(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [debouncedCode, tab]);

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
              <MonacoEditor value={code} onChange={setCode} language="markdown" />
            </section>

            <div
              className={`resizer ${isDragging ? "active" : ""}`}
              onPointerDown={startDrag}
            />

            <section className="pane thumbnails-pane" style={{ width: `${100 - leftWidth}%` }}>
              <div className="pane-body">
                <PreviewThumbnails
                  ref={thumbRef}
                  code={debouncedCode}
                  title="Anteprima"
                  forceReloadKey={forceReloadKey}
                />
              </div>
            </section>
          </div>
        )}

        {tab === "editor" && (
          <section className="pane editor-pane fullscreen">
            <MonacoEditor value={code} onChange={setCode} language="markdown" />
          </section>
        )}

        {tab === "preview" && (
          <section className="pane preview-pane fullscreen">
            <Preview code={debouncedCode} mode="preview" />
          </section>
        )}
      </div>
    </div>
  );
}
