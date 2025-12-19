// src/App.tsx
// ----------------------------------------------------
// Main entry of the Presenter app.
// Now uses the Project Model correctly:
// Each project is a folder containing:
//   slides.md
//   assets/
//   metadata.json
// ----------------------------------------------------

import { useEffect, useState } from "react";
import HomePage from "./pages/HomePage";
import EditorPage from "./pages/EditorPage";

import type { OpenedProject } from "./core/types";
import { invoke } from "@tauri-apps/api/core";

export default function App() {
  const [route, setRoute] = useState<"home" | "editor">("home");

  // OpenedProject = { info: ProjectInfo, metadata: ProjectMetadata, content: string }
  const [project, setProject] = useState<OpenedProject | null>(null);

  const [initialized, setInitialized] = useState(false);

  // Initialize backend recent.json on startup
  useEffect(() => {
    (async () => {
      try {
        const payload = JSON.stringify([
          {
            path: "/Users/mattia/Desktop/example_project",
            lastOpened: new Date().toISOString()
          }
        ]);

        console.log("Invoking Rust: write_recent_json");
        const res = await invoke<string>("write_recent_json", { content: payload });
        console.log("Rust response:", res);
      } catch (err) {
        console.warn("Unable to write recent.json via Rust:", err);
      }

      setInitialized(true);
    })();
  }, []);

  if (!initialized) {
    return (
      <div
        style={{
          color: "white",
          height: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          fontFamily: "sans-serif"
        }}
      >
        Initializing…
      </div>
    );
  }

  // -------- HOME ROUTE --------
  if (route === "home") {
    return (
      <HomePage
        onNew={(proj) => {
          if (!proj) return;
          setProject(proj);
          setRoute("editor");
        }}
        onOpen={(proj) => {
          if (!proj) return;
          setProject(proj);
          setRoute("editor");
        }}
      />
    );
  }

  // -------- EDITOR ROUTE --------
  if (!project) {
    return <div>Error: project is null</div>;
  }

  return (
    <EditorPage
      initialContent={project.content}
      projectInfo={project.info}
      projectMetadata={project.metadata}
      onBack={() => {
        setRoute("home");
      }}
    />
  );
}
