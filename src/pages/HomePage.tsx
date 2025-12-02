// src/pages/HomePage.tsx
// -------------------------------------------------------------
// Homepage with:
//  - New Project
//  - Open Project
//  - Recent Projects
// -------------------------------------------------------------

import { useEffect, useState } from "react";
import type { OpenedProject } from "../core/types";
import { selectBaseFolder, createProjectAt, openExistingProject } from "../core/fsProjects";
import { cleanupRecentFiles, loadRecentFiles } from "../core/recent";
import { exists } from "@tauri-apps/plugin-fs";
import { open } from "@tauri-apps/plugin-dialog";
import { PlusCircle, FolderOpen, Clock } from "lucide-react";
import ProjectNameDialog from "../components/ProjectNameDialog";
import { setProjectDir } from "../core/projectDir";   // <-- aggiunto

interface RecentItem {
  path: string;
  lastOpened: string;
}

interface HomePageProps {
  onNew: (proj: OpenedProject | null) => void;
  onOpen: (proj: OpenedProject | null) => void;
}

export default function HomePage({ onNew, onOpen }: HomePageProps) {
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [showDialog, setShowDialog] = useState(false);
  const [pendingBaseDir, setPendingBaseDir] = useState<string | null>(null);

  // Load recent list on startup
  useEffect(() => {
    (async () => {
      await cleanupRecentFiles();
      const list = await loadRecentFiles();
      setRecent(list);
    })();
  }, []);

  // STEP 1: choose base folder
  async function handleNewProject() {
    const baseDir = await selectBaseFolder();
    if (!baseDir) return;

    setPendingBaseDir(baseDir);
    setShowDialog(true);
  }

  // STEP 2: choose project name
  async function handleCreateProject(name: string) {
    setShowDialog(false);

    if (!pendingBaseDir) return;

    const proj = await createProjectAt(pendingBaseDir, name);
    if (proj) {
      // SAVE GLOBAL PROJECT DIR
      setProjectDir(proj.info.projectDir);

      onNew(proj);

      const updated = await loadRecentFiles();
      setRecent(updated);
    }

    setPendingBaseDir(null);
  }

  // Open existing project
  async function handleOpen() {
    const proj = await openExistingProject();
    if (proj) {
      // SAVE GLOBAL PROJECT DIR
      setProjectDir(proj.info.projectDir);

      onOpen(proj);

      const updated = await loadRecentFiles();
      setRecent(updated);
    }
  }

  // Open from recent list
  async function handleOpenRecent(item: RecentItem) {
    try {
      const slidesPath = `${item.path}/slides.md`;

      if (!(await exists(slidesPath))) {
        alert("This project no longer exists.");
        return;
      }

      // macOS sandbox re-auth
      const selected = await open({
        directory: true,
        multiple: false,
        defaultPath: item.path,
        title: "Reopen project folder",
      });

      if (!selected || typeof selected !== "string") {
        alert("Cannot open this project. Please select it again.");
        return;
      }

      const proj = await openExistingProject();
      if (proj) {
        // SAVE GLOBAL PROJECT DIR
        setProjectDir(proj.info.projectDir);

        onOpen(proj);
      }

      const updated = await loadRecentFiles();
      setRecent(updated);
    } catch (err) {
      console.error("Error opening recent project:", err);
      alert("Unable to open this project. It may have been moved or deleted.");
    }
  }

  // Date formatting
  function formatDateSafe(dateStr: string): string {
    try {
      if (!dateStr) return "—";

      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "—";

      const pad = (n: number) => n.toString().padStart(2, "0");

      return `${pad(d.getHours())}:${pad(d.getMinutes())}, ${pad(
        d.getDate()
      )}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
    } catch {
      return "—";
    }
  }

  return (
    <div className="homepage">
      <h1 className="title">Welcome to Presenter</h1>

      <div className="actions">
        <button className="btn" onClick={handleNewProject}>
          <PlusCircle size={20} /> New Project
        </button>

        <button className="btn" onClick={handleOpen}>
          <FolderOpen size={20} /> Open Project
        </button>
      </div>

      <ProjectNameDialog
        visible={showDialog}
        defaultName="New Presentation"
        onCancel={() => setShowDialog(false)}
        onConfirm={handleCreateProject}
      />

      {recent.length > 0 && (
        <div className="recent-section">
          <div className="recent-header">
            <h3>
              <Clock size={16} /> Recent Projects
            </h3>
          </div>

          <ul className="recent-list">
            {recent.map((r) => (
              <li key={r.path}>
                <button className="recent-item" onClick={() => handleOpenRecent(r)}>
                  <div className="recent-row">
                    <span className="recent-name">{r.path.split("/").pop()}</span>
                    <span className="recent-date">{formatDateSafe(r.lastOpened)}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {recent.length === 0 && (
        <p style={{ marginTop: 40, opacity: 0.6 }}>
          No recent projects yet. Create or open a project.
        </p>
      )}
    </div>
  );
}
