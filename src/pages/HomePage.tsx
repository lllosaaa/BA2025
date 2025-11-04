// src/pages/HomePage.tsx
// -------------------------------------------------------------
// Homepage screen with "New Project", "Open Project",
// and a Recent Files list loaded from appDataDir/recent.json.
// -------------------------------------------------------------

import { useEffect, useState } from "react";
import { openProject } from "../core/fs";
import {
  loadRecentFiles,
  cleanupRecentFiles,
  RecentItem,
  saveRecentFiles,
} from "../core/recent";
import { readTextFile } from "@tauri-apps/plugin-fs";
import { PlusCircle, FolderOpen, Clock, Trash2 } from "lucide-react";

interface HomePageProps {
  onNew: () => void;
  onOpen: (data: { path: string; content: string }) => void;
}

export default function HomePage({ onNew, onOpen }: HomePageProps) {
  const [recent, setRecent] = useState<RecentItem[]>([]);

  // Load recent files when page mounts
  useEffect(() => {
    (async () => {
      await cleanupRecentFiles();
      const list = await loadRecentFiles();
      setRecent(list);
    })();
  }, []);

  // Open a new file via dialog
  async function handleOpen() {
    const project = await openProject();
    if (project) onOpen(project);
  }

  // Open one of the recent files
  async function handleOpenRecent(item: RecentItem) {
    try {
      const content = await readTextFile(item.path);
      onOpen({ path: item.path, content });
    } catch {
      alert("❌ Unable to open this file. It may have been moved or deleted.");
    }
  }

  // Clear all recent files
  async function handleClearRecent() {
    await saveRecentFiles([]);
    setRecent([]);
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

      {recent.length > 0 && (
        <div className="recent-section">
          <div className="recent-header">
            <h3>
              <Clock size={16} /> Recent Files
            </h3>
            <button className="clear-btn" onClick={handleClearRecent}>
              <Trash2 size={14} /> Clear
            </button>
          </div>

          <ul className="recent-list">
            {recent.map((r) => (
              <li key={r.path}>
                <button
                  className="recent-item"
                  onClick={() => handleOpenRecent(r)}
                >
                  <span className="recent-name">
                    {r.path.split("/").pop()}
                  </span>
                  <span className="recent-date">
                    {new Date(r.lastOpened).toLocaleString()}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {recent.length === 0 && (
        <p style={{ marginTop: 40, opacity: 0.6 }}>
          No recent files yet. Open or save a project to see it here.
        </p>
      )}
    </div>
  );
}
