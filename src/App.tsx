import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import PreviewThumbnails, { PreviewThumbnailsRef } from "./components/PreviewThumbnails";
import Preview from "./components/Preview";
import { buildExportHtml } from "./core/exportHtml";
import "./styles.css";
import { invoke } from "@tauri-apps/api/core";
import MonacoEditor, { MonacoEditorRef } from "./components/MonacoEditor";
import SnippetDropdown from "./components/SnippetDropdown";

// --- debounce hook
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
`# Presentation
## Slide 1

Content for the first slide.

---
# Second page
## Slide 2

More content for the second slide.

---
# Third page
## Slide 3

Some text for the third slide.

---
# Fourth page
## Slide 4

Last slide of the presentation.`
  );

  const [tab, setTab] = useState<"edit+thumbs" | "editor" | "preview">("edit+thumbs");
  const [leftWidth, setLeftWidth] = useState<number>(60);
  const [forceReloadKey, setForceReloadKey] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<PreviewThumbnailsRef>(null);
  const editorRef = useRef<MonacoEditorRef>(null);

  const debouncedCode = useDebouncedValue(code, 300);
  const htmlExport = useMemo(
    () => buildExportHtml(debouncedCode, "Presentation"),
    [debouncedCode]
  );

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
        title: "Presentation",
      });
      alert(`✅ PDF exported successfully:\n${result}`);
    } catch (err) {
      alert(`❌ Error exporting PDF:\n${err}`);
    } finally {
      setIsExporting(false);
    }
  }, [htmlExport]);

  // --- resizer logic
  const startDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  }, []);
  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      let pct = ((e.clientX - rect.left) / rect.width) * 100;
      pct = Math.max(25, Math.min(75, pct));
      setLeftWidth(pct);
    },
    [isDragging]
  );
  const endDrag = useCallback(() => setIsDragging(false), []);

  // --- auto refresh thumbnails
  useEffect(() => {
    if (tab !== "edit+thumbs") return;
    const delay = 800;
    const timer = setTimeout(() => setForceReloadKey(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [debouncedCode, tab]);

  return (
    <div className="app">
      {isExporting && (
        <div className="loading-overlay">
          <div className="loading-box">
            <div className="spinner" />
            <p>Exporting PDF…</p>
          </div>
        </div>
      )}

      <div className="topbar">
        <div className="left">
          <strong>Presenter</strong>
        </div>

        <div className="center">
          <button
            className={tab === "edit+thumbs" ? "active" : ""}
            onClick={() => setTab("edit+thumbs")}
          >
            Editor + Thumbnails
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
          {/* 🔹 Dropdown for snippets */}
          <SnippetDropdown
            onInsert={(text) => editorRef.current?.insertSnippet(text)}
          />

          {tab !== "preview" && (
            <>
              <button onClick={exportHtml}>⬇️ Export HTML</button>
              <button onClick={exportPdf} disabled={isExporting}>
                {isExporting ? "🖨️ Exporting…" : "🖨️ Export PDF"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="content">
        {/* --- Combined mode (editor + thumbnails) --- */}
        {tab === "edit+thumbs" && (
          <div
            className="split-container"
            ref={containerRef}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
          >
            <section
              className="pane editor-pane"
              style={{ width: `${leftWidth}%` }}
            >
              <MonacoEditor
                ref={editorRef}
                value={code}
                onChange={setCode}
                language="markdown"
              />
            </section>

            <div
              className={`resizer ${isDragging ? "active" : ""}`}
              onPointerDown={startDrag}
            />

            <section
              className="pane thumbnails-pane"
              style={{ width: `${100 - leftWidth}%` }}
            >
              <div className="pane-body">
                <PreviewThumbnails
                  ref={thumbRef}
                  code={debouncedCode}
                  title="Preview"
                  forceReloadKey={forceReloadKey}
                />
              </div>
            </section>
          </div>
        )}

        {/* --- Editor fullscreen --- */}
        {tab === "editor" && (
          <section
            className="pane editor-pane fullscreen"
            style={{ display: "flex" }}
          >
            <MonacoEditor
              ref={editorRef}
              value={code}
              onChange={setCode}
              language="markdown"
            />
          </section>
        )}

        {/* --- Preview fullscreen --- */}
        {tab === "preview" && (
          <section className="pane preview-pane fullscreen">
            <Preview code={debouncedCode} mode="preview" />
          </section>
        )}
      </div>
    </div>
  );
}
