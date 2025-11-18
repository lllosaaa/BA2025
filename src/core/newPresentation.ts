// ------------------------------------------------------------
// newPresentation.ts
// Generates a new Markdown presentation with a default frontmatter.
// Called when the user selects "New Project" on the HomePage.
// ------------------------------------------------------------

export function generateNewPresentation(): string {
  const date = new Date().toISOString().split("T")[0];

  return `---
title: New Presentation
author: 
theme: black
date: ${date}
---

# First Slide
Welcome to your new presentation.

---
# Second Slide
More content here.
`;
}
