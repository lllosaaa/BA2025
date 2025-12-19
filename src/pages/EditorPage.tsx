// src/pages/EditorPage.tsx
// ----------------------------------------------------
// Editor page for:
//  - Editing slides.md
//  - Live Reveal.js preview (iframe)
//  - Export HTML / PDF (default path = project folder)
//  - InsertToolbar
// ----------------------------------------------------

import { useState, useCallback, useRef, useEffect } from "react";
import PreviewThumbnails, { PreviewThumbnailsRef } from "../components/PreviewThumbnails";
import Preview from "../components/Preview";
import { buildExportHtml, exportHtml as exportHtmlDialog } from "../core/exportHtml";
import { saveSlides, saveMetadata } from "../core/project";
import type { ProjectMetadata } from "../core/project";
import "../styles.css";
import { invoke } from "@tauri-apps/api/core";
import MonacoEditor, { MonacoEditorRef } from "../components/MonacoEditor";
import InsertToolbar from "../components/InsertToolbar";

import { parseFrontmatter } from "../core/frontmatter";
import { updateFrontmatterKey } from "../core/frontmatterUpdate";
import type { ProjectInfo } from "../core/project";

const CUSTOM_CSS_PATH = "project://assets/custom.css";

function coerceTitle(value: any, fallback: string): string {
  if (typeof value === "string") {
    const t = value.trim();
    if (t.length > 0) return t;
  }
  return fallback;
}

// ----------------------------------------------------
// Simple debounce hook
// ----------------------------------------------------
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

// ----------------------------------------------------
// Types
// ----------------------------------------------------
interface EditorPageProps {
  initialContent: string;
  projectInfo: ProjectInfo;
  projectMetadata: ProjectMetadata;
  onBack: () => void;
}

// ----------------------------------------------------
// Component
// ----------------------------------------------------
export default function EditorPage({ initialContent, projectInfo, projectMetadata, onBack }: EditorPageProps) {
  const [code, setCode] = useState<string>(initialContent);

  const initialFM = parseFrontmatter(initialContent).data;
  const resolvedMetadata: ProjectMetadata = {
    ...projectMetadata,
    theme: projectMetadata.theme ?? initialFM.theme,
    transition: projectMetadata.transition ?? initialFM.transition,
  };
  const [metadata, setMetadata] = useState<ProjectMetadata>(resolvedMetadata);

  const [tab, setTab] = useState<"edit+thumbs" | "editor" | "preview">("edit+thumbs");
  const [leftWidth, setLeftWidth] = useState<number>(60);
  const [forceReloadKey, setForceReloadKey] = useState<number>(0);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState(false);
  const isPreviewTab = tab === "preview";
  const customCssEnabled = (metadata.custom_css ?? "").includes("assets/custom.css");

  const initialTheme = resolvedMetadata.theme ?? initialFM.theme ?? "black";
  const [theme, setTheme] = useState<string>(initialTheme);

  const [showExportPopup, setShowExportPopup] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<PreviewThumbnailsRef>(null);
  const editorRef = useRef<MonacoEditorRef>(null);

  const debouncedCode = useDebouncedValue(code, 300);

  const frontmatter = parseFrontmatter(code).data;
  const fmTitle = coerceTitle(frontmatter.title, coerceTitle(metadata.title, "Presentation"));
  const themeSelectValue = customCssEnabled ? "custom" : theme;

  // ----------------------------------------------------
  // FIX #1 — Build HTML for export WITHOUT project://
  // ----------------------------------------------------
  const [htmlExport, setHtmlExport] = useState<string>("");

  useEffect(() => {
    let cancelled = false;

    async function build() {
      try {
        // Disable project:// rewriting inside markdownEngine
        (window as any).__TAURI_EXPORT_MODE__ = true;

        const html = await buildExportHtml(debouncedCode, fmTitle, theme, metadata);

        (window as any).__TAURI_EXPORT_MODE__ = false;

        if (!cancelled) setHtmlExport(html);
      } catch (err) {
        console.error("Error building export HTML:", err);
        (window as any).__TAURI_EXPORT_MODE__ = false;
      }
    }

    build();
    return () => { cancelled = true; };
  }, [debouncedCode, fmTitle, theme, metadata]);

  // ----------------------------------------------------
  // Theme change → update frontmatter
  // ----------------------------------------------------
  function handleThemeChange(newTheme: string) {
    if (newTheme === "custom") {
      const baseTheme = "white";
      setTheme(baseTheme);
      setMetadata((prev) => ({
        ...prev,
        theme: baseTheme,
        custom_css: CUSTOM_CSS_PATH,
      }));
      setCode((prev) => updateFrontmatterKey(prev, "theme", baseTheme));
      return;
    }

    setTheme(newTheme);
    setMetadata((prev) => ({
      ...prev,
      theme: newTheme,
      custom_css: "",
    }));
    setCode((prev) => updateFrontmatterKey(prev, "theme", newTheme));
  }

  // ----------------------------------------------------
  // Transition change → update metadata (+ frontmatter for compatibility)
  // ----------------------------------------------------
  function handleTransitionChange(newTransition: string) {
    setMetadata((prev) => ({ ...prev, transition: newTransition }));
    setCode((prev) => updateFrontmatterKey(prev, "transition", newTransition));
  }

  // ----------------------------------------------------
  // Save slides
  // ----------------------------------------------------
  const handleSmartSave = useCallback(async () => {
    try {
      await saveSlides(projectInfo, code);
      await saveMetadata(projectInfo, metadata);
      alert("Saved successfully");
    } catch (err) {
      alert(`Error saving file:\n${err}`);
    }
  }, [code, projectInfo, metadata]);

  // ----------------------------------------------------
  // EXPORT HTML
  // ----------------------------------------------------
  const handleExportHtml = useCallback(async () => {
    try {
      setShowExportPopup(false);

      (window as any).__TAURI_EXPORT_MODE__ = true;

      await exportHtmlDialog(code, fmTitle, theme, metadata, projectInfo.projectDir);

      (window as any).__TAURI_EXPORT_MODE__ = false;

    } catch (err) {
      (window as any).__TAURI_EXPORT_MODE__ = false;
      alert(`Error exporting HTML:\n${err}`);
    }
  }, [code, theme, fmTitle, projectInfo.projectDir, metadata]);

  // ----------------------------------------------------
  // EXPORT PDF
  // ----------------------------------------------------
  const handleExportPdf = useCallback(async () => {
    try {
      setShowExportPopup(false);
      setIsExporting(true);

      if (!htmlExport) {
        alert("Internal error: export HTML was not generated.");
        return;
      }

      (window as any).__TAURI_EXPORT_MODE__ = true;

      const result = await invoke<string>("export_pdf", {
        htmlcontent: htmlExport,
        title: fmTitle,
        projectDir: projectInfo.projectDir,
      });

      (window as any).__TAURI_EXPORT_MODE__ = false;

      alert(`PDF exported successfully:\n${result}`);
    } catch (err) {
      (window as any).__TAURI_EXPORT_MODE__ = false;
      alert(`Error exporting PDF:\n${err}`);
    } finally {
      setIsExporting(false);
    }
  }, [htmlExport, fmTitle, projectInfo.projectDir]);

  // ----------------------------------------------------
  // Splitter dragging
  // ----------------------------------------------------
  const startDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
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

  useEffect(() => {
    if (tab !== "edit+thumbs") return;
    const delay = 800;
    const timer = setTimeout(() => setForceReloadKey(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [debouncedCode, tab]);

  // ----------------------------------------------------
  // RENDER
  // ----------------------------------------------------
  return (
    <div className="app">
      {/* Export overlay */}
      {isExporting && (
        <div className="loading-overlay">
          <div className="loading-box">
            <div className="spinner" />
            <p>Exporting PDF…</p>
          </div>
        </div>
      )}

      {/* Export popup */}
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
            <p style={{ color: "#ccc" }}>Choose the format:</p>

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
                Export HTML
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
                Export PDF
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

      {/* Top bar */}
      {!isPreviewTab && (
      <div className="topbar">
        <div className="left">
          <button onClick={onBack}>← Home</button> &nbsp;
          <strong>{projectInfo.projectDir.split("/").pop()}</strong>
        </div>

        <div className="center view-switch">
          <button className={tab === "edit+thumbs" ? "active" : ""} onClick={() => setTab("edit+thumbs")}>
            Editor + Thumbnails
          </button>
          <button className={tab === "editor" ? "active" : ""} onClick={() => setTab("editor")}>
            Editor
          </button>
          <button className={isPreviewTab ? "active" : ""} onClick={() => setTab("preview")}>
            Preview
          </button>
        </div>

        <div className="right controls">
          <div className="control-group">
            <label htmlFor="themeSelect">Theme</label>
            <select
              id="themeSelect"
              className="control-select"
              value={themeSelectValue}
              onChange={(e) => handleThemeChange(e.target.value)}
            >
              <option value="black">Black</option>
              <option value="white">White</option>
              <option value="moon">Moon</option>
              <option value="night">Night</option>
              <option value="simple">Simple</option>
              <option value="serif">Serif</option>
              <option value="solarized">Solarized</option>
              <option value="custom">Custom (assets/custom.css)</option>
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="transitionSelect">Transition</label>
            <select
              id="transitionSelect"
              className="control-select"
              value={metadata.transition ?? "fade"}
              onChange={(e) => handleTransitionChange(e.target.value)}
            >
              <option value="fade">Fade</option>
              <option value="slide">Slide</option>
              <option value="convex">Convex</option>
              <option value="concave">Concave</option>
              <option value="zoom">Zoom</option>
              <option value="none">None</option>
            </select>
          </div>

          <div className="actions">
            <button className="ghost" onClick={handleSmartSave}>Save</button>
            <button onClick={() => setShowExportPopup(true)}>Export</button>
          </div>
        </div>
      </div>
      )}

      {/* Tab: editor + thumbnails */}
      {tab === "edit+thumbs" && (
        <div
          className="split-container"
          ref={containerRef}
          style={{ display: "flex", flexDirection: "row", height: "100%", width: "100%" }}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
        >
          {/* Editor */}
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
                width: 80,
                flexShrink: 0,
                height: "100%",
                overflow: "visible",
                position: "relative",
                zIndex: 10,
              }}
            >
              <InsertToolbar
                projectInfo={projectInfo}
                onInsert={(snippet: string) => editorRef.current?.insertSnippet(snippet)}
              />
            </div>

            <div style={{ flex: 1, height: "100%" }}>
              <MonacoEditor
                key={theme}
                ref={editorRef}
                value={code}
                onChange={setCode}
                language="markdown"
              />
            </div>
          </section>

          {/* Resizer */}
          <div
            className={`resizer ${isDragging ? "active" : ""}`}
            onPointerDown={startDrag}
            style={{
              width: 6,
              cursor: "col-resize",
              background: isDragging ? "#555" : "transparent",
            }}
          />

          {/* Thumbnail pane */}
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
                revealVersion={metadata.reveal_version}
                customCss={metadata.custom_css}
                customJs={metadata.custom_js}
              />
            </div>
          </section>
        </div>
      )}

      {/* Tab: full editor */}
      {tab === "editor" && (
        <section
          className="pane editor-pane fullscreen"
          style={{ display: "flex", flexDirection: "row", height: "100%", width: "100%", overflow: "hidden" }}
        >
          <div
              style={{
                display: "flex",
                flexDirection: "column",
                background: "#1a1b1f",
                borderRight: "1px solid #2a2b31",
                width: 80,
                flexShrink: 0,
                height: "100%",
                overflow: "visible",
                position: "relative",
                zIndex: 10,
            }}
          >
            <InsertToolbar
              projectInfo={projectInfo}
              onInsert={(snippet: string) => editorRef.current?.insertSnippet(snippet)}
            />
          </div>

          <div style={{ flex: 1, height: "100%", overflow: "hidden" }}>
            <MonacoEditor
              key={theme}
              ref={editorRef}
              value={code}
              onChange={setCode}
              language="markdown"
            />
          </div>
        </section>
      )}

      {/* Fullscreen Preview */}
      {tab === "preview" && (
        <div
          style={{
            position: "relative",
            height: "100%",
            width: "100%",
            background: "#000",
          }}
        >
          <button
            onClick={() => setTab("edit+thumbs")}
            style={{
              position: "absolute",
              top: 16,
              left: 16,
              zIndex: 9999,
              padding: "8px 14px",
              borderRadius: "6px",
              background: "rgba(0,0,0,0.7)",
              color: "white",
              border: "1px solid #333",
              cursor: "pointer",
              fontSize: "0.9rem",
              backdropFilter: "blur(4px)",
            }}
          >
            ← Back
          </button>

          <section
            className="pane preview-pane fullscreen"
            style={{
              height: "100%",
              width: "100%",
              overflow: "hidden",
            }}
          >
            <Preview
              code={debouncedCode}
              mode="fullscreen"
              theme={theme}
              metadata={metadata}
            />
          </section>
        </div>
      )}
    </div>
  );
}
