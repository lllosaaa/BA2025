// src/core/markdownImageEmbed.ts
// -------------------------------------------------------------
// Converts local image references in Markdown into base64 data URIs.
// Used only for preview and thumbnails so that iframe rendering works
// without file:// access.
// -------------------------------------------------------------

import { readFile } from "@tauri-apps/plugin-fs";
import { extname } from "@tauri-apps/api/path";

/**
 * Converts a binary buffer to a Base64 string.
 */
function bufferToBase64(buffer: Uint8Array): string {
  let binary = "";
  const len = buffer.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(buffer[i]);
  }
  return window.btoa(binary);
}

/**
 * Finds all Markdown images referencing local paths (./, ../, images/)
 * and converts them to inline base64.
 */
export async function embedLocalImages(
  markdown: string,
  projectDir: string
): Promise<string> {
  const imgRegex = /!\[[^\]]*\]\(([^)]+)\)/g;

  const matches = [...markdown.matchAll(imgRegex)];

  let result = markdown;

  for (const m of matches) {
    const originalPath = m[1].trim();

    // Skip remote images
    if (originalPath.startsWith("http://") || originalPath.startsWith("https://")) {
      continue;
    }

    // Build full path
    const fullPath =
      originalPath.startsWith("/")
        ? originalPath
        : `${projectDir}/${originalPath}`;

    try {
      const bytes = await readFile(fullPath);
      const base64 = bufferToBase64(bytes);

      const ext = (await extname(originalPath)).toLowerCase();
      const mime =
        ext === ".png"
          ? "image/png"
          : ext === ".jpg" || ext === ".jpeg"
          ? "image/jpeg"
          : ext === ".gif"
          ? "image/gif"
          : "image/png";

      const dataUri = `data:${mime};base64,${base64}`;

      // Replace ONLY this match
      result = result.replace(m[1], dataUri);
    } catch (err) {
      console.error("Unable to inline image:", originalPath, err);
      continue;
    }
  }

  return result;
}
