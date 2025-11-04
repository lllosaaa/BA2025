// src/pages/EditorPage.tsx
// ----------------------------------------------------
// Markdown editor page with live preview, save/export,
// PDF generation and theme selection for Reveal.js export.
// ----------------------------------------------------

import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import PreviewThumbnails, { PreviewThumbnailsRef } from "../components/PreviewThumbnails";
import Preview from "../components/Preview";
import { buildExportHtml } from "../core/exportHtml";
import { saveProject } from "../core/fs";
import "../styles.css";
import { invoke } from "@tauri-apps/api/core";
import MonacoEditor, { MonacoEditorRef } from "../components/MonacoEditor";
import InsertToolbar from "../components/InsertToolbar";

// --- debounce hook
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

interface EditorPageProps {
  initialContent: string;
  filePath?: string;
  onBack: () => void;
}

export default function EditorPage({ initialContent, filePath, onBack }: EditorPageProps) {
  const [code, setCode] = useState<string>(initialContent);
  const [currentPath, setCurrentPath] = useState<string | undefined>(filePath);
  const [tab, setTab] = useState<"edit+thumbs" | "editor" | "preview">("edit+thumbs");
  const [leftWidth, setLeftWidth] = useState<number>(60);
  const [forceReloadKey, setForceReloadKey] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState(false);
  const [theme, setTheme] = useState<string>("black");

  const containerRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<PreviewThumbnailsRef>(null);
  const editorRef = useRef<MonacoEditorRef>(null);

  const debouncedCode = useDebouncedValue(code, 300);

  // Build HTML presentation using current theme
  const htmlExport = useMemo(
    () => buildExportHtml(debouncedCode, "Presentation", theme),
    [debouncedCode, theme]
  );

  // --- EXPORT HTML
  const exportHtml = useCallback(() => {
    const blob = new Blob([htmlExport], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "presentation.html";
    a.click();
    URL.revokeObjectURL(url);
  }, [htmlExport]);

  // --- EXPORT PDF (tauri command)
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

  // --- SAVE and SAVE AS
  const handleSave = useCallback(async () => {
    const path = await saveProject(code, currentPath);
    if (path) {
      setCurrentPath(path);
      alert(`✅ Saved successfully:\n${path}`);
    }
  }, [code, currentPath]);

  const handleSaveAs = useCallback(async () => {
    const path = await saveProject(code, undefined);
    if (path) {
      setCurrentPath(path);
      alert(`✅ Saved as new file:\n${path}`);
    }
  }, [code]);

  // --- drag resize logic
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
          <button onClick={onBack}>← Home</button> &nbsp;
          <strong>{currentPath ? currentPath.split("/").pop() : "Untitled"}</strong>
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
          {tab !== "preview" && (
            <>
              <label htmlFor="themeSelect">Theme:</label>
              <select
                id="themeSelect"
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
              >
                <option value="black">Black</option>
                <option value="white">White</option>
                <option value="moon">Moon</option>
                <option value="night">Night</option>
                <option value="simple">Simple</option>
                <option value="serif">Serif</option>
                <option value="solarized">Solarized</option>
              </select>

              <button onClick={handleSave}>💾 Save</button>
              <button onClick={handleSaveAs}>📝 Save As…</button>
              <button onClick={exportHtml}>⬇️ Export HTML</button>
              <button onClick={exportPdf} disabled={isExporting}>
                {isExporting ? "🖨️ Exporting…" : "🖨️ Export PDF"}
              </button>
            </>
          )}
        </div>
      </div>

      {tab === "edit+thumbs" && (
        <div
          className="split-container"
          ref={containerRef}
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "stretch",
            height: "100%",
            width: "100%",
          }}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
        >
          <section
            className="pane editor-pane"
            style={{
              width: `${leftWidth}%`,
              display: "flex",
              flexDirection: "row",
              alignItems: "stretch",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                background: "#1a1b1f",
                borderRight: "1px solid #2a2b31",
                width: 48,
                flexShrink: 0,
                height: "100%",
                overflow: "visible",
                position: "relative",
                zIndex: 10,
              }}
            >
              <InsertToolbar
                onInsert={(snippet) => editorRef.current?.insertSnippet(snippet)}
              />
            </div>
            <div style={{ flex: 1, height: "100%" }}>
              <MonacoEditor
                ref={editorRef}
                value={code}
                onChange={setCode}
                language="markdown"
              />
            </div>
          </section>

          <div
            className={`resizer ${isDragging ? "active" : ""}`}
            onPointerDown={startDrag}
            style={{
              width: 6,
              cursor: "col-resize",
              background: isDragging ? "#555" : "transparent",
            }}
          />

          <section
            className="pane thumbnails-pane"
            style={{
              width: `${100 - leftWidth}%`,
              overflow: "auto",
              borderLeft: "1px solid #2a2b31",
            }}
          >
            <div className="pane-body">
              <PreviewThumbnails
                ref={thumbRef}
                code={debouncedCode}
                title="Preview"
                forceReloadKey={forceReloadKey}
                theme={theme}
              />
            </div>
          </section>
        </div>
      )}

      {tab === "editor" && (
        <section
          className="pane editor-pane fullscreen"
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "stretch",
            height: "100%",
            width: "100%",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              background: "#1a1b1f",
              borderRight: "1px solid #2a2b31",
              width: 48,
              flexShrink: 0,
              height: "100%",
              overflow: "visible",
              position: "relative",
              zIndex: 10,
            }}
          >
            <InsertToolbar
              onInsert={(snippet) => editorRef.current?.insertSnippet(snippet)}
            />
          </div>
          <div style={{ flex: 1, height: "100%", overflow: "hidden" }}>
            <MonacoEditor
              ref={editorRef}
              value={code}
              onChange={setCode}
              language="markdown"
            />
          </div>
        </section>
      )}

      {tab === "preview" && (
        <section className="pane preview-pane fullscreen">
          <Preview code={debouncedCode} mode="preview" theme={theme} />
        </section>
      )}
    </div>
  );
}
