import { open } from "@tauri-apps/plugin-dialog";
import { readTextFile } from "@tauri-apps/plugin-fs";
import { PlusCircle, FolderOpen } from "lucide-react";

interface HomePageProps {
  onNew: () => void;
  onOpen: (data: { path: string; content: string }) => void;
}

export default function HomePage({ onNew, onOpen }: HomePageProps) {
  async function handleOpen() {
    const selected = await open({
      multiple: false,
      filters: [{ name: "Markdown", extensions: ["md", "reveal.md"] }],
    });
    if (!selected) return;
    const content = await readTextFile(selected as string);
    onOpen({ path: selected as string, content });
  }

  return (
    <div className="homepage">
      <h1 className="title">Welcome to Presenter</h1>
      <div className="actions">
        <button className="btn" onClick={onNew}>
          <PlusCircle size={20} /> New Project
        </button>
        <button className="btn" onClick={handleOpen}>
          <FolderOpen size={20} /> Open Project
        </button>
      </div>
    </div>
  );
}
