// src/App.tsx
// ----------------------------------------------------
// Entry point of the Presenter app
// Ensures appDataDir exists on startup (Tauri v2 compatible).
// ----------------------------------------------------

import { useEffect, useState } from "react";
import HomePage from "./pages/HomePage";
import EditorPage from "./pages/EditorPage";
import { appDataDir } from "@tauri-apps/api/path";
import { exists, create } from "@tauri-apps/plugin-fs";

export default function App() {
  const [route, setRoute] = useState<"home" | "editor">("home");
  const [project, setProject] = useState<{ path?: string; content: string }>({
    content: "",
  });
  const [initialized, setInitialized] = useState(false);

  // Ensure appDataDir exists when the app starts
  useEffect(() => {
    (async () => {
      try {
        const dir = await appDataDir();
        const hasDir = await exists(dir);
        if (!hasDir) {
          await create(dir); 
          console.log("📁 Created appDataDir on startup:", dir);
        } else {
          console.log("📂 appDataDir already exists:", dir);
        }
      } catch (err) {
        console.error("❌ Failed to ensure appDataDir:", err);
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
        Initializing…
      </div>
    );
  }

  // --- Simple routing between Home and Editor ---
  if (route === "home") {
    return (
      <HomePage
        onNew={() => {
          setProject({
            content: `# Presentation
## Slide 1

Content for the first slide.

---
# Second page
## Slide 2

More content for the second slide.`,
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

  return (
    <EditorPage
      initialContent={project.content}
      filePath={project.path}
      onBack={() => setRoute("home")}
    />
  );
}
