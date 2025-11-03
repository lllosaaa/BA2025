import React from "react";

interface SnippetDropdownProps {
  onInsert: (text: string) => void;
}

const SNIPPETS = [
  { label: "---  New Slide", value: "\n---\n# Slide Title\n\nSlide content\n" },
  { label: "--  Sub-slide", value: "\n--\n## Subslide Title\n\nSubslide content\n" },
  { label: "#  Heading 1", value: "# " },
  { label: "## Heading 2", value: "## " },
  { label: "> Quote", value: "> " },
  { label: "Note block", value: "Note:\nSpeaker notes here...\n" },
];

export default function SnippetDropdown({ onInsert }: SnippetDropdownProps) {
  return (
    <select
      onChange={(e) => {
        const val = e.target.value;
        if (val) {
          onInsert(val);
          e.target.selectedIndex = 0; // reset to default
        }
      }}
      style={{
        background: "#2b2e34",
        color: "#eaeaea",
        border: "1px solid #444",
        borderRadius: 6,
        padding: "4px 8px",
        fontSize: 13,
      }}
    >
      <option value="">Insert snippet…</option>
      {SNIPPETS.map((s) => (
        <option key={s.label} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}
