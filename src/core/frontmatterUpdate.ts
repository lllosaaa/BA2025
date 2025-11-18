// ------------------------------------------------------------
// frontmatterUpdate.ts
// Updates or inserts a YAML frontmatter key.
// Used for automatic theme updates from dropdown, etc.
// ------------------------------------------------------------

/**
 * Update or create a frontmatter key-value pair.
 * Keeps the rest of the file unchanged.
 */
export function updateFrontmatterKey(
  markdown: string,
  key: string,
  value: string
): string {
  const fmRegex = /^---\n([\s\S]*?)\n---\s*/;
  const match = markdown.match(fmRegex);

  // Case: no frontmatter exists → create one
  if (!match) {
    const block = `---\n${key}: ${value}\n---\n\n`;
    return block + markdown;
  }

  const fmContent = match[1];
  const body = markdown.replace(fmRegex, "");

  const lines = fmContent.split("\n");
  let found = false;

  const updated = lines.map((line) => {
    if (line.startsWith(key + ":")) {
      found = true;
      return `${key}: ${value}`;
    }
    return line;
  });

  if (!found) {
    updated.push(`${key}: ${value}`);
  }

  const newFrontmatter = `---\n${updated.join("\n")}\n---\n\n`;

  return newFrontmatter + body;
}
