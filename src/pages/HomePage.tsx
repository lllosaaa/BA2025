// src/pages/HomePage.tsx
// -------------------------------------------------------------
// Homepage with:
//  - New Project
//  - Open Project
// -------------------------------------------------------------

import { useState } from "react";
import type { OpenedProject } from "../core/types";
import { selectBaseFolder, createProjectAt, openExistingProject } from "../core/fsProjects";
import { PlusCircle, FolderOpen } from "lucide-react";
import ProjectNameDialog from "../components/ProjectNameDialog";
import { setProjectDir } from "../core/projectDir";   // <-- aggiunto

interface HomePageProps {
  onNew: (proj: OpenedProject | null) => void;
  onOpen: (proj: OpenedProject | null) => void;
}

export default function HomePage({ onNew, onOpen }: HomePageProps) {
  const [showDialog, setShowDialog] = useState(false);
  const [pendingBaseDir, setPendingBaseDir] = useState<string | null>(null);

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
    </div>
  );
}
