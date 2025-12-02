// -------------------------------------------------------------
// Global Project Directory Manager
// -------------------------------------------------------------
// This module provides a simple and reliable way to store and
// retrieve the currently opened project directory.
// The preview, thumbnails, import dialogs and other components
// rely on this value to locate images and assets.
// -------------------------------------------------------------

/**
 * Store the absolute path of the currently opened project.
 */
export function setProjectDir(path: string) {
  (window as any).__TAURI_PROJECT_DIR__ = path;
}

/**
 * Returns the absolute path of the current project directory,
 * or null if no project is loaded yet.
 */
export function getProjectDir(): string | null {
  return (window as any).__TAURI_PROJECT_DIR__ ?? null;
}
