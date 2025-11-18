// src/components/ProjectNameDialog.tsx
// ------------------------------------------------------
// Nice modal dialog to ask for the project name.
// ------------------------------------------------------

import { useState } from "react";

interface Props {
  visible: boolean;
  defaultName?: string;
  onCancel: () => void;
  onConfirm: (name: string) => void;
}

export default function ProjectNameDialog({
  visible,
  defaultName = "New Presentation",
  onCancel,
  onConfirm,
}: Props) {
  const [name, setName] = useState(defaultName);

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
      }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 420,
          background: "#1f1f23",
          color: "white",
          borderRadius: 12,
          padding: "24px 28px",
          boxShadow: "0 6px 25px rgba(0,0,0,0.5)",
          fontFamily: "Inter, sans-serif",
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: "1.4rem" }}>
          Create New Project
        </h2>

        <label style={{ display: "block", marginBottom: 8 }}>
          Project name:
        </label>

        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: 6,
            border: "1px solid #444",
            background: "#2c2c31",
            color: "white",
            fontSize: "1rem",
            marginBottom: 20,
          }}
        />

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
          <button
            onClick={onCancel}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              background: "#333",
              border: "none",
              color: "#bbb",
              cursor: "pointer",
            }}
          >
            Cancel
          </button>

          <button
            onClick={() => onConfirm(name.trim())}
            style={{
              padding: "8px 14px",
              borderRadius: 6,
              background: "#2563eb",
              border: "none",
              color: "white",
              cursor: "pointer",
            }}
            disabled={name.trim().length === 0}
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
