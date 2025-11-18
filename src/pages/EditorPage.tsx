// src/pages/EditorPage.tsx
// ----------------------------------------------------
// Markdown editor page with live preview, save/export,
// PDF generation and theme selection for Reveal.js export.
// ----------------------------------------------------

import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import PreviewThumbnails, { PreviewThumbnailsRef } from "../components/PreviewThumbnails";
import Preview from "../components/Preview";
import { buildExportHtml, exportHtml as exportHtmlDialog } from "../core/exportHtml";
import { saveProject } from "../core/fs";
import "../styles.css";
import { invoke } from "@tauri-apps/api/core";
import MonacoEditor, { MonacoEditorRef } from "../components/MonacoEditor";
import InsertToolbar from "../components/InsertToolbar";

// 🔥 NEW: frontmatter utilities
import { parseFrontmatter } from "../core/frontmatter";
import { updateFrontmatterKey } from "../core/frontmatterUpdate";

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
  // --- Editor content state
  const [code, setCode] = useState<string>(initialContent);
  const [currentPath, setCurrentPath] = useState<string | undefined>(filePath);
  const [tab, setTab] = useState<"edit+thumbs" | "editor" | "preview">("edit+thumbs");
  const [leftWidth, setLeftWidth] = useState<number>(60);
  const [forceReloadKey, setForceReloadKey] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState(false);

  // 🔥 NEW: theme is now read from frontmatter
  const initialFrontmatter = parseFrontmatter(initialContent).data;
  const initialTheme = initialFrontmatter.theme ?? "black";
  const [theme, setTheme] = useState<string>(initialTheme);

  const [showExportPopup, setShowExportPopup] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<PreviewThumbnailsRef>(null);
  const editorRef = useRef<MonacoEditorRef>(null);

  const debouncedCode = useDebouncedValue(code, 300);

  // Build HTML presentation using current theme
  const htmlExport = useMemo(
    () => buildExportHtml(debouncedCode, "Presentation", theme),
    [debouncedCode, theme]
  );

  // 🔥 NEW: when user selects a new theme → update frontmatter
  function handleThemeChange(newTheme: string) {
    setTheme(newTheme);
    setCode(prev => updateFrontmatterKey(prev, "theme", newTheme));
  }

  // --- SMART SAVE (Save or Save As)
  const handleSmartSave = useCallback(async () => {
    try {
      let path: string | null | undefined;

      if (currentPath) {
        path = await saveProject(code, currentPath);
      } else {
        path = await saveProject(code, undefined);
      }

      if (path === null) path = undefined;

      if (path) {
        setCurrentPath(path);
        alert(`✅ Saved successfully:\n${path}`);
      }
    } catch (err) {
      alert(`❌ Error saving file:\n${err}`);
    }
  }, [code, currentPath]);

  // --- EXPORT ACTIONS (triggered by popup buttons)
  const handleExportHtml = useCallback(async () => {
    try {
      setShowExportPopup(false);
      await exportHtmlDialog(code, "Presentation", theme);
    } catch (err) {
      alert(`❌ Error exporting HTML:\n${err}`);
    }
  }, [code, theme]);

  const handleExportPdf = useCallback(async () => {
    try {
      setShowExportPopup(false);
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
      {/* --- Overlay for PDF export progress */}
      {isExporting && (
        <div className="loading-overlay">
          <div className="loading-box">
            <div className="spinner" />
            <p>Exporting PDF…</p>
          </div>
        </div>
      )}

      {/* --- Export popup overlay */}
      {showExportPopup && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
          onClick={() => setShowExportPopup(false)}
        >
          <div
            style={{
              backgroundColor: "#1f1f23",
              color: "#fff",
              borderRadius: "1rem",
              boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
              padding: "2rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "1rem",
              minWidth: "320px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: "1.25rem", fontWeight: 600 }}>Export Presentation</h2>
            <p style={{ color: "#ccc", marginBottom: "0.5rem" }}>Choose the format:</p>
            <div style={{ display: "flex", gap: "1rem" }}>
              <button
                onClick={handleExportHtml}
                style={{
                  backgroundColor: "#2563eb",
                  padding: "0.5rem 1rem",
                  borderRadius: "0.5rem",
                  border: "none",
                  cursor: "pointer",
                  color: "white",
                }}
              >
                Export as HTML
              </button>
              <button
                onClick={handleExportPdf}
                style={{
                  backgroundColor: "#16a34a",
                  padding: "0.5rem 1rem",
                  borderRadius: "0.5rem",
                  border: "none",
                  cursor: "pointer",
                  color: "white",
                }}
              >
                Export as PDF
              </button>
            </div>
            <button
              onClick={() => setShowExportPopup(false)}
              style={{
                marginTop: "0.5rem",
                color: "#aaa",
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* --- Top bar */}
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
                onChange={(e) => handleThemeChange(e.target.value)}
              >
                <option value="black">Black</option>
                <option value="white">White</option>
                <option value="moon">Moon</option>
                <option value="night">Night</option>
                <option value="simple">Simple</option>
                <option value="serif">Serif</option>
                <option value="solarized">Solarized</option>
              </select>

              <button onClick={handleSmartSave}>💾 Save</button>
              <button onClick={() => setShowExportPopup(true)}>📤 Export…</button>
            </>
          )}
        </div>
      </div>

      {/* --- Editor + thumbnails */}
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

      {/* --- Editor only */}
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

      {/* --- Preview only */}
      {tab === "preview" && (
        <section className="pane preview-pane fullscreen">
          <Preview code={debouncedCode} mode="preview" theme={theme} />
        </section>
      )}
    </div>
  );
}
