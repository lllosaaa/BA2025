// src/pages/HomePage.tsx
// -------------------------------------------------------------
// Homepage screen with "New Project", "Open Project",
// and a Recent Files list loaded from appDataDir/recent.json (via Rust).
// Supports macOS sandbox re-authorization if files can't be read.
// -------------------------------------------------------------

import { useEffect, useState } from "react";
import { openProject } from "../core/fs";
import { cleanupRecentFiles, loadRecentFiles } from "../core/recent";
import { exists, readTextFile } from "@tauri-apps/plugin-fs";
import { open } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";
import { PlusCircle, FolderOpen, Clock } from "lucide-react";

interface RecentItem {
  path: string;
  lastOpened: string;
}

interface HomePageProps {
  onNew: () => void;
  onOpen: (data: { path: string; content: string }) => void;
}

export default function HomePage({ onNew, onOpen }: HomePageProps) {
  const [recent, setRecent] = useState<RecentItem[]>([]);

  // Load recent.json from backend when the page mounts
  useEffect(() => {
    (async () => {
      try {
        const json = await invoke<string>("read_recent_json");
        const parsed = JSON.parse(json);

        // Normalize keys (Rust -> JS)
        const normalized: RecentItem[] = parsed.map((item: any) => ({
          path: item.path,
          lastOpened: item.lastOpened ?? item.last_opened ?? "",
        }));

        setRecent(normalized);
        console.log("📂 Loaded recent.json from Rust:", normalized);
      } catch (err) {
        console.warn("⚠️ Backend recent.json unavailable, fallback to local recent.ts");
        await cleanupRecentFiles();
        const list = await loadRecentFiles();
        setRecent(list);
      }
    })();
  }, []);

  // Open a new file via dialog
  async function handleOpen() {
    const project = await openProject();
    if (project) {
      onOpen(project);
      try {
        const json = await invoke<string>("read_recent_json");
        const parsed = JSON.parse(json);
        const normalized: RecentItem[] = parsed.map((item: any) => ({
          path: item.path,
          lastOpened: item.lastOpened ?? item.last_opened ?? "",
        }));
        setRecent(normalized);
      } catch (err) {
        console.error("⚠️ Failed to refresh recent.json:", err);
      }
    }
  }

  // Open one of the recent files (with macOS sandbox re-authorization)
  async function handleOpenRecent(item: RecentItem) {
    try {
      // 1️⃣ Check if file exists at saved path
      const fileExists = await exists(item.path);
      if (!fileExists) {
        alert("⚠️ The file no longer exists at the saved location.");
        return;
      }

      // 2️⃣ Try reading file content
      let content: string;
      try {
        content = await readTextFile(item.path);
      } catch (e) {
        console.warn("⚠️ Direct read failed, requesting re-authorization:", e);
        // macOS sandbox: ask user to reselect the file to renew access
        const selected = await open({
          multiple: false,
          defaultPath: item.path,
          title: "Reopen file",
        });
        if (!selected || typeof selected !== "string") {
          alert("❌ Cannot access this file. Please select it again.");
          return;
        }
        content = await readTextFile(selected);
        // Update backend with new path (if different)
        await invoke("append_recent_entry", { path: selected });
      }

      // 3️⃣ Open file in editor
      onOpen({ path: item.path, content });

      // 4️⃣ Refresh timestamp in backend
      await invoke("append_recent_entry", { path: item.path });

      // 5️⃣ Reload recent list
      const json = await invoke<string>("read_recent_json");
      const parsed = JSON.parse(json);
      const normalized: RecentItem[] = parsed.map((item: any) => ({
        path: item.path,
        lastOpened: item.lastOpened ?? item.last_opened ?? "",
      }));
      setRecent(normalized);
    } catch (err) {
      console.error("❌ Error opening recent file:", err);
      alert("❌ Unable to open this file. It may have been moved or deleted.");
    }
  }

  // Format date as hh:mm, dd.mm.yyyy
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
          </div>

          <ul className="recent-list">
            {recent.map((r) => (
              <li key={r.path}>
                <button
                  className="recent-item"
                  onClick={() => handleOpenRecent(r)}
                >
                  <div className="recent-row">
                    <span className="recent-name">{r.path.split("/").pop()}</span>
                    <span className="recent-date">
                      {formatDateSafe(r.lastOpened)}
                    </span>
                  </div>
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
