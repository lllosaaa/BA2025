// src/pages/HomePage.tsx
// -------------------------------------------------------------
// Homepage with:
//  - New Project  (choose base folder + project name dialog)
//  - Open Project
//  - Recent Projects
// -------------------------------------------------------------

import { useEffect, useState } from "react";
import type { OpenedProject } from "../core/types";

import {
  selectBaseFolder,
  createProjectAt,
  openExistingProject,
} from "../core/fsProjects";

import { cleanupRecentFiles, loadRecentFiles } from "../core/recent";

import { exists } from "@tauri-apps/plugin-fs";
import { open } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";

import { PlusCircle, FolderOpen, Clock } from "lucide-react";
import ProjectNameDialog from "../components/ProjectNameDialog";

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

  // Popup state
  const [showDialog, setShowDialog] = useState(false);
  const [pendingBaseDir, setPendingBaseDir] = useState<string | null>(null);

  // Load recent projects from backend or local fallback
  useEffect(() => {
    (async () => {
      try {
        const json = await invoke<string>("read_recent_json");
        const parsed = JSON.parse(json);

        const normalized: RecentItem[] = parsed.map((item: any) => ({
          path: item.path,
          lastOpened: item.lastOpened ?? item.last_opened ?? "",
        }));

        setRecent(normalized);
      } catch (err) {
        console.warn("Backend recent.json unavailable, using local fallback.");
        await cleanupRecentFiles();
        const list = await loadRecentFiles();
        setRecent(list);
      }
    })();
  }, []);

  // --- CREATE NEW PROJECT (STEP 1: choose base dir) ---
  async function handleNewProject() {
    const baseDir = await selectBaseFolder();
    if (!baseDir) return;

    setPendingBaseDir(baseDir);
    setShowDialog(true);
  }

  // --- CREATE NEW PROJECT (STEP 2: enter project name) ---
  async function handleCreateProject(name: string) {
    setShowDialog(false);

    if (!pendingBaseDir) return;

    const proj = await createProjectAt(pendingBaseDir, name);
    if (proj) {
      onNew(proj);

      // Refresh recent list
      try {
        const json = await invoke<string>("read_recent_json");
        const parsed = JSON.parse(json);

        const normalized: RecentItem[] = parsed.map((item: any) => ({
          path: item.path,
          lastOpened: item.lastOpened ?? item.last_opened ?? "",
        }));

        setRecent(normalized);
      } catch {}
    }

    setPendingBaseDir(null);
  }

  // --- OPEN EXISTING PROJECT ---
  async function handleOpen() {
    const proj = await openExistingProject();
    if (proj) {
      onOpen(proj);

      // Refresh recent list
      try {
        const json = await invoke<string>("read_recent_json");
        const parsed = JSON.parse(json);

        const normalized: RecentItem[] = parsed.map((item: any) => ({
          path: item.path,
          lastOpened: item.lastOpened ?? item.last_opened ?? "",
        }));

        setRecent(normalized);
      } catch {}
    }
  }

  // --- OPEN FROM RECENT ---
  async function handleOpenRecent(item: RecentItem) {
    try {
      const slidesExists = await exists(item.path + "/slides.md");
      if (!slidesExists) {
        alert("This project no longer exists at the saved location.");
        return;
      }

      // macOS sandbox: renew access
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
      if (proj) onOpen(proj);

      // Renew timestamp in backend
      await invoke("append_recent_entry", { path: item.path });

      // Reload recent list
      const json = await invoke<string>("read_recent_json");
      const parsed = JSON.parse(json);

      const normalized: RecentItem[] = parsed.map((item: any) => ({
        path: item.path,
        lastOpened: item.lastOpened ?? item.last_opened ?? "",
      }));

      setRecent(normalized);
    } catch (err) {
      console.error("Error opening recent project:", err);
      alert("Unable to open this project. It may have been moved or deleted.");
    }
  }

  // Format date
  function formatDateSafe(dateStr: string): string {
    try {
      if (!dateStr) return "—";
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return "—";

      const hours = d.getHours().toString().padStart(2, "0");
      const minutes = d.getMinutes().toString().padStart(2, "0");
      const day = d.getDate().toString().padStart(2, "0");
      const month = (d.getMonth() + 1).toString().padStart(2, "0");
      const year = d.getFullYear();

      return `${hours}:${minutes}, ${day}.${month}.${year}`;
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

      {/* --- PROJECT NAME POPUP --- */}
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
          No recent projects yet. Create or open a project to see it here.
        </p>
      )}
    </div>
  );
}
