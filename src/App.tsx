import { useState } from "react";
import HomePage from "./pages/HomePage";
import EditorPage from "./pages/EditorPage";

export default function App() {
  const [route, setRoute] = useState<"home" | "editor">("home");
  const [project, setProject] = useState<{ path?: string; content: string }>({
    content: "",
  });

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
