// src/components/InsertToolbar.tsx
// ---------------------------------------------------------------------
// Toolbar used to insert Markdown snippets into the Monaco editor.
// Supports importing an external image file, copying it into
// the project's /assets folder, and inserting a Markdown reference.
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
  Columns,
  LayoutGrid,
} from "lucide-react";

import { open } from "@tauri-apps/plugin-dialog";
import type { ProjectInfo } from "../core/project";
import { importImageToProject } from "../core/fsProjects";
import { JSX } from "react";

interface InsertToolbarProps {
  projectInfo: ProjectInfo;
  onInsert: (snippet: string) => void;
}

// NEW — LAYOUT SNIPPETS
const LAYOUT_TITLE_2COLS = `
---
<!-- .slide: data-layout="two-columns" -->
# Slide title

Left column content...
***
Right column content...
`;

const LAYOUT_COLS_3 = `
---
<!-- .slide: data-layout="cols-3" -->

Column 1...
***
Column 2...
***
Column 3...
`;

const LAYOUT_TITLE_COLS_3 = `
---
<!-- .slide: data-layout="title-cols-3" -->
# Title
Subtitle or short description.

***
Column 1...

***
Column 2...

***
Column 3...
`;

const LAYOUT_TITLE_GRID_4 = `
---
<!-- .slide: data-layout="title-grid-4" -->
# Title of the slide


***
Card 1

***
Card 2

***
Card 3

***
Card 4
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
  // Toolbar sections (grouped buttons)
  // -----------------------------------------------------
  const sections: Array<{
    title: string;
    buttons: Array<{
      label: string;
      icon: JSX.Element;
      snippet?: string;
      onClick?: () => void;
    }>;
  }> = [
    {
      title: "Slide",
      buttons: [
        {
          label: "New slide (---)",
          icon: <Plus size={18} />,
          snippet: "\n---\n# Slide title\n\nSlide content\n",
        },
        {
          label: "Sub-slide (--)",
          icon: <CornerDownRight size={18} />,
          snippet: "\n--\n## Sub-slide title\n\nSub-slide content\n",
        },
      ],
    },
    {
      title: "Text",
      buttons: [
        { label: "Heading 1 (#)", icon: <Type size={18} />, snippet: "# " },
        {
          label: "Bullet list (-)",
          icon: <List size={18} />,
          snippet: "- Item 1\n- Item 2\n- Item 3\n",
        },
        {
          label: "Numbered list (1.)",
          icon: <ListOrdered size={18} />,
          snippet: "1. First\n2. Second\n3. Third\n",
        },
        { label: "Quote block", icon: <Quote size={18} />, snippet: "> Quote here\n>" },
        {
          label: "Speaker note",
          icon: <MessageSquare size={18} />,
          snippet: "note:\nSpeaker notes here...\n",
        },
        {
          label: "Code block",
          icon: <Code2 size={18} />,
          snippet: "```js {data-line-numbers}\nconsole.log('Hello');\n```",
        },
      ],
    },
    {
      title: "Layout",
      buttons: [
        { label: "Title + 2 columns", icon: <Columns size={18} />, snippet: LAYOUT_TITLE_2COLS },
        { label: "3 columns", icon: <Columns size={18} />, snippet: LAYOUT_COLS_3 },
        { label: "Title + 3 columns", icon: <LayoutGrid size={18} />, snippet: LAYOUT_TITLE_COLS_3 },
        { label: "Title + 2x2 grid", icon: <LayoutGrid size={18} />, snippet: LAYOUT_TITLE_GRID_4 },
      ],
    },
    {
      title: "Media",
      buttons: [
        {
          label: "Insert image",
          icon: <ImageIcon size={18} />,
          onClick: handleInsertImage,
        },
      ],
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
        alignItems: "stretch",
        gap: 12,
        padding: "10px 12px 10px 16px",
        height: "100%",
        overflow: "visible",
        position: "relative",
        boxSizing: "border-box",
      }}
    >
      {sections.map((section) => (
        <div
          key={section.title}
          style={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div
            style={{
              fontSize: 11,
              textTransform: "uppercase",
              letterSpacing: 0.6,
              color: "#9ba0aa",
              alignSelf: "flex-start",
              paddingLeft: 2,
              marginBottom: 4,
            }}
          >
            {section.title}
          </div>

          {section.buttons.map((b) => (
            <div key={b.label} style={{ position: "relative", overflow: "visible", marginBottom: 6 }}>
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
                onClick={() => {
                  if (b.onClick) {
                    b.onClick();
                  } else if (b.snippet) {
                    onInsert(b.snippet);
                  }
                }}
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
                  minWidth: 36,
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
        </div>
      ))}
    </div>
  );
}