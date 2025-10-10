export function toRevealSections(htmlOrMdxRendered: string): string {
  const parts = htmlOrMdxRendered
    .split(/\n---\n/g)
    .map(s => s.trim())
    .filter(Boolean);
  return parts.map(p => `<section>${p}</section>`).join('\n');
}
