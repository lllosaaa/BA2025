// src-tauri/src/create_project.rs
// -------------------------------------------------------------
// Rust-side project creation.
// Creates:
//   projectDir/
//     assets/
//     slides.md (with front matter + example slides)
//     metadata.json
// -------------------------------------------------------------

use std::fs;
use std::path::PathBuf;
use chrono::Local;
use serde_json::json;

#[tauri::command]
pub fn create_project(path: String) -> Result<String, String> {
    let project_dir = PathBuf::from(&path);

    // Extract folder name → project title
    let project_name = project_dir
        .file_name()
        .unwrap()
        .to_string_lossy()
        .to_string();

    // Create main project folder
    if let Err(err) = fs::create_dir_all(&project_dir) {
        return Err(format!("Failed to create project folder: {:?}", err));
    }

    // Create assets/
    let assets = project_dir.join("assets");
    if let Err(err) = fs::create_dir_all(&assets) {
        return Err(format!("Failed to create assets folder: {:?}", err));
    }

    // Format date dd-mm-yyyy
    let date_str = Local::now().format("%d-%m-%Y").to_string();

    // slides.md with full template
    let slides = project_dir.join("slides.md");

    let content = format!(
r#"---
title: {title}
author:
theme: moon
transition: fade
date: {date}
---

# Presentation
## Slide 1

Content for the first slide.

---
# Second page
## Slide 2

More content for the second slide.
"#,
        title = project_name,
        date = date_str
    );

    if let Err(err) = fs::write(&slides, content) {
        return Err(format!("Failed to write slides.md: {:?}", err));
    }

    // metadata.json (minimal)
    let metadata = project_dir.join("metadata.json");
    let json_data = json!({
        "title": project_name,
        "theme": "moon",
        "transition": "fade",
        "reveal_version": "5.0.2",
        "custom_css": "",
        "custom_js": "",
        "author": "",
        "date": date_str
    });

    if let Err(err) = fs::write(&metadata, serde_json::to_string_pretty(&json_data).unwrap()) {
        return Err(format!("Failed to write metadata.json: {:?}", err));
    }

    Ok(path)
}
