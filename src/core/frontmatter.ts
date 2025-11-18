// ------------------------------------------------------------
// frontmatter.ts
// Minimal YAML front-matter extractor.
// Supports only a single block at the top of the file.
//
// ---
// key: value
// key2: value2
// ---
//
// Returns:
//   { data: Record<string, any>, content: string }
// ------------------------------------------------------------

import * as yaml from "js-yaml";

export interface FrontmatterResult {
  data: Record<string, any>;
  content: string;
}

/**
 * Extract YAML frontmatter from a Markdown string.
 * If no frontmatter exists, returns empty data.
 */
export function parseFrontmatter(input: string): FrontmatterResult {
  const regex = /^---\n([\s\S]*?)\n---\s*/;

  const match = input.match(regex);

  if (!match) {
    return {
      data: {},
      content: input,
    };
  }

  const yamlText = match[1];

  let parsed: Record<string, any> = {};
  try {
    parsed = (yaml.load(yamlText) as Record<string, any>) || {};
  } catch (err) {
    console.warn("Failed to parse YAML frontmatter:", err);
  }

  const content = input.replace(regex, "");

  return {
    data: parsed,
    content,
  };
}
