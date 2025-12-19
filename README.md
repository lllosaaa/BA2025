# mdslide
<img width="141" alt="image" src="https://github.zhaw.ch/user-attachments/assets/31251b66-2887-48a1-bb05-250a543024a4" />


<img width="1536" alt="domanda 14" src="https://github.zhaw.ch/user-attachments/assets/70e5ed6a-9d91-4a77-a03e-77d8e147b843" />

mdslide is a cross-platform desktop editor for creating web-based presentations using Markdown and Reveal.js.
The application combines a modern web-based user interface with a native backend, providing a lightweight, offline-first workflow for writing, previewing, and exporting presentations.

The project was developed as part of a Bachelor’s thesis at the School of Engineering.

---

## Features

* Markdown-based presentation editing
* Real-time preview powered by Reveal.js
* Support for horizontal (---) and vertical (--) slides
* Slide-level layouts via `data-layout` attributes
* Insert Toolbar for assisted Markdown editing
* Project-based workflow with local file storage
* Standalone HTML export
* PDF export via DeckTape
* Fully offline-capable
* Cross-platform (macOS, Windows, Linux)

---

## Technology Stack

### Frontend

* React
* TypeScript
* Vite
* Monaco Editor
* Reveal.js
* Lucide Icons

### Backend

* Tauri (v2)
* Rust
* Tauri plugins (FS, Dialog, Shell, App Data)

---

## Architecture Overview

```
+---------------------------+
|        React UI           |
|                           |
|  Editor  Preview  Toolbar |
|      |        |           |
+------+--------+-----------+
       |
       |  Markdown → HTML
       v
+---------------------------+
|    Rendering Pipeline     |
|  (frontmatter, layouts,  |
|   Reveal.js integration) |
+---------------------------+
       |
       v
+---------------------------+
|      Tauri Backend        |
|                           |
|  File system access       |
|  Export (HTML / PDF)      |
|  Native dialogs           |
+---------------------------+
```

---

## Project Structure

Each presentation is managed as a local project directory:

```
project-root/
├── slides.md          # Presentation content (Markdown)
├── assets/            # Images and media files
├── metadata.json      # Project-level configuration
```

This structure is automatically created using the **Create Project** action in the application.

---

## Markdown Syntax

### Slide separation

```md
# Slide 1
Content

---
# Slide 2
Content

--
## Vertical slide
```

### Layout example

```md
---
<!-- .slide: data-layout="two-columns" -->
# Slide title

Left column content
***
Right column content
```

Layouts are applied at slide level and interpreted during rendering.

---

## Live Preview

<img width="1536" alt="domanda 17" src="https://github.zhaw.ch/user-attachments/assets/91caa1ab-c5cc-4d78-92c3-30214479cff7" />


* Markdown is parsed and converted into Reveal.js-compatible HTML
* Preview is rendered inside an isolated iframe
* Updates are propagated automatically without full reloads
* Preview behavior matches exported output

---

## Export

<img width="1536" alt="domanda 18" src="https://github.zhaw.ch/user-attachments/assets/30384d5c-603e-4781-8b51-10119086bef6" />

### HTML Export

* Generates a standalone Reveal.js presentation
* Includes all required assets
* Can be opened in any modern browser (offline)

### PDF Export

* Uses DeckTape for conversion
* Export handled by the Tauri backend
* Native system dialog for destination selection

---

## Development Setup

### Requirements

* Node.js (LTS)
* Rust toolchain
* Tauri prerequisites
  [https://tauri.app/start/prerequisites/](https://tauri.app/start/prerequisites/)

### Install dependencies

```bash
npm install
```

### Run in development mode

```bash
npm run tauri dev
```

### Build the application

```bash
npm run tauri build
```

---

## Status

This project is a functional prototype / beta version developed in the context of a Bachelor’s thesis.
Core features are implemented and stable, while further extensions are planned.

---

## Possible Future Extensions

* Advanced template and plugin system
* Git-based versioning for projects
* Settings and information page
* Modular update system
* AI-assisted content generation
* Improved testing and robustness

---

## Author

Mattia Losa
Bachelor’s Thesis – Computer Science
School of Engineering
