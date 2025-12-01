// src/components/InsertToolbar.tsx
// ---------------------------------------------------------------------
// Toolbar used to insert Markdown snippets into the Monaco editor.
// Supports importing an external image file, copying it into
// the project's /images folder, and inserting a Markdown reference.
// ---------------------------------------------------------------------

import {
  Plus,
  CornerDownRight,
  List,
  ListOrdered,
  Quote,
  Code2,
  Image as ImageIcon,
  MessageSquare,
  Type,
  Columns, // NEW ICON
} from "lucide-react";

import { open } from "@tauri-apps/plugin-dialog";
import type { ProjectInfo } from "../core/project";
import { importImageToProject } from "../core/fsProjects";

interface InsertToolbarProps {
  projectInfo: ProjectInfo;
  onInsert: (snippet: string) => void;
}

// NEW — LAYOUT SNIPPET (Title + Two Columns)
const LAYOUT_TITLE_2COLS = `
# Your Title

*Column 1*
Write here...

*Column 2*
Write here...

---
`;

export default function InsertToolbar({ projectInfo, onInsert }: InsertToolbarProps) {
  // -----------------------------------------------------
  // Handle inserting an image:
  // -----------------------------------------------------
  async function handleInsertImage() {
    try {
      const selected = await open({
        multiple: false,
        filters: [
          { name: "Images", extensions: ["png", "jpg", "jpeg", "gif", "webp"] },
        ],
      });

      if (!selected || typeof selected !== "string") return;

      // Copy into project directory
      const relativePath = await importImageToProject(
        projectInfo.projectDir,
        selected
      );

      const markdown = `![image](${relativePath})\n`;
      onInsert(markdown);
    } catch (err) {
      console.error("Error importing image:", err);
    }
  }

  // -----------------------------------------------------
  // Toolbar buttons (static snippets)
  // -----------------------------------------------------
  const buttons = [
    {
      label: "New Slide (---)",
      icon: <Plus size={18} />,
      snippet: "\n---\n# Slide Title\n\nSlide content\n",
    },
    {
      label: "Sub-slide (--)",
      icon: <CornerDownRight size={18} />,
      snippet: "\n--\n## Subslide Title\n\nSubslide content\n",
    },
    { label: "Heading 1 (#)", icon: <Type size={18} />, snippet: "# " },
    {
      label: "Bullet List (-)",
      icon: <List size={18} />,
      snippet: "- Item 1\n- Item 2\n- Item 3\n",
    },
    {
      label: "Numbered List (1.)",
      icon: <ListOrdered size={18} />,
      snippet: "1. First\n2. Second\n3. Third\n",
    },
    { label: "Quote Block", icon: <Quote size={18} />, snippet: "> Quote here\n>" },
    {
      label: "Speaker Note",
      icon: <MessageSquare size={18} />,
      snippet: "Note:\nSpeaker notes here...\n",
    },
    {
      label: "Code Block",
      icon: <Code2 size={18} />,
      snippet: "```\nconsole.log('Hello');\n```",
    },

    // -----------------------------------------------------
    // NEW LAYOUT BUTTON: Title + Two Columns
    // -----------------------------------------------------
    {
      label: "Title + Two Columns",
      icon: <Columns size={18} />,
      snippet: LAYOUT_TITLE_2COLS,
    },
  ];

  // -----------------------------------------------------
  // RENDER TOOLBAR
  // -----------------------------------------------------
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "10px",
        paddingTop: 10,
        height: "100%",
        overflow: "visible",
        position: "relative",
      }}
    >
      {/* Static snippet buttons */}
      {buttons.map((b) => (
        <div key={b.label} style={{ position: "relative", overflow: "visible" }}>
          <div
            className="toolbar-tooltip"
            style={{
              position: "absolute",
              left: "48px",
              top: "50%",
              transform: "translateY(-50%) translateX(0)",
              background: "#2b2e34",
              color: "#eaeaea",
              padding: "4px 8px",
              fontSize: 12,
              borderRadius: 6,
              opacity: 0,
              pointerEvents: "none",
              transition: "opacity 0.15s ease, transform 0.15s ease",
              whiteSpace: "nowrap",
              boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
              zIndex: 100,
            }}
          >
            {b.label}
          </div>

          <button
            onClick={() => onInsert(b.snippet)}
            onMouseEnter={(e) => {
              const tooltip = e.currentTarget.parentElement?.querySelector(
                ".toolbar-tooltip"
              ) as HTMLDivElement | null;

              if (tooltip) {
                tooltip.style.opacity = "1";
                tooltip.style.transform = "translateY(-50%) translateX(4px)";
              }
              e.currentTarget.style.background = "#3a3d45";
            }}
            onMouseLeave={(e) => {
              const tooltip = e.currentTarget.parentElement?.querySelector(
                ".toolbar-tooltip"
              ) as HTMLDivElement | null;

              if (tooltip) {
                tooltip.style.opacity = "0";
                tooltip.style.transform = "translateY(-50%) translateX(0)";
              }
              e.currentTarget.style.background = "#2b2e34";
            }}
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: "#2b2e34",
              color: "#eaeaea",
              border: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "background 0.2s",
            }}
          >
            {b.icon}
          </button>
        </div>
      ))}

      {/* Insert image */}
      <div style={{ position: "relative", overflow: "visible" }}>
        <div
          className="toolbar-tooltip"
          style={{
            position: "absolute",
            left: "48px",
            top: "50%",
            transform: "translateY(-50%) translateX(0)",
            background: "#2b2e34",
            color: "#eaeaea",
            padding: "4px 8px",
            fontSize: 12,
            borderRadius: 6,
            opacity: 0,
            pointerEvents: "none",
            transition: "opacity 0.15s ease, transform 0.15s ease",
            whiteSpace: "nowrap",
            boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
            zIndex: 100,
          }}
        >
          Insert Image
        </div>

        <button
          onClick={handleInsertImage}
          onMouseEnter={(e) => {
            const tooltip = e.currentTarget.parentElement?.querySelector(
              ".toolbar-tooltip"
            ) as HTMLDivElement | null;

            if (tooltip) {
              tooltip.style.opacity = "1";
              tooltip.style.transform = "translateY(-50%) translateX(4px)";
            }
            e.currentTarget.style.background = "#3a3d45";
          }}
          onMouseLeave={(e) => {
            const tooltip = e.currentTarget.parentElement?.querySelector(
              ".toolbar-tooltip"
            ) as HTMLDivElement | null;

            if (tooltip) {
              tooltip.style.opacity = "0";
              tooltip.style.transform = "translateY(-50%) translateX(0)";
            }
            e.currentTarget.style.background = "#2b2e34";
          }}
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: "#2b2e34",
            color: "#eaeaea",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition: "background 0.2s",
          }}
        >
          <ImageIcon size={18} />
        </button>
      </div>
    </div>
  );
}
