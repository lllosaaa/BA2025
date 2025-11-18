// src/App.tsx
// ----------------------------------------------------
// Entry point of the Presenter app
// Invokes the Rust command to write dynamic JSON content
// inside ~/Library/Application Support/com.ba-hs25/recent.json
// ----------------------------------------------------

import { useEffect, useState } from "react";
import HomePage from "./pages/HomePage";
import EditorPage from "./pages/EditorPage";
import { invoke } from "@tauri-apps/api/core";

// 🔥 NEW: import default frontmatter generator
import { generateNewPresentation } from "./core/newPresentation";

export default function App() {
  const [route, setRoute] = useState<"home" | "editor">("home");
  const [project, setProject] = useState<{ path?: string; content: string }>({
    content: "",
  });
  const [initialized, setInitialized] = useState(false);

  // ✅ On startup: invoke Rust command to write JSON data in recent.json
  useEffect(() => {
    (async () => {
      try {
        const payload = JSON.stringify([
          {
            path: "/Users/mattia/Desktop/presentazione_test.md",
            lastOpened: new Date().toISOString(),
          },
        ]);

        console.log("🚀 Invoking Rust command: write_recent_json");
        const result = await invoke<string>("write_recent_json", {
          content: payload,
        });
        console.log("🧩 Rust response:", result);
      } catch (err) {
        console.error("❌ Failed to invoke write_recent_json:", err);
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
          fontFamily: "sans-serif",
        }}
      >
        Writing JSON test data…
      </div>
    );
  }

  // --- Simple routing between Home and Editor ---
  if (route === "home") {
    return (
      <HomePage
        onNew={() => {
          // 🔥 UPDATED: nuova presentazione con frontmatter automatico
          setProject({
            content: generateNewPresentation(),
          });
          setRoute("editor");
        }}
        onOpen={(data) => {
          setProject(data);
          setRoute("editor");
        }}
      />
    );
  }

  // EditorPage now includes theme + export HTML system
  return (
    <EditorPage
      initialContent={project.content}
      filePath={project.path}
      onBack={() => setRoute("home")}
    />
  );
}
