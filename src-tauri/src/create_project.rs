use std::fs;
use std::path::PathBuf;

#[tauri::command]
pub fn create_project(path: String) -> Result<String, String> {
    let project_dir = PathBuf::from(&path);

    // Create main project folder
    if let Err(e) = fs::create_dir_all(&project_dir) {
        return Err(format!("Failed to create project folder: {}", e));
    }

    // Create assets/
    let assets = project_dir.join("assets");
    if let Err(e) = fs::create_dir_all(&assets) {
        return Err(format!("Failed to create assets folder: {}", e));
    }

    // slides.md
    let slides = project_dir.join("slides.md");
    if let Err(e) = fs::write(&slides, "# New Presentation\n") {
        return Err(format!("Failed to write slides.md: {}", e));
    }

    // metadata.json
    let metadata = project_dir.join("metadata.json");
    if let Err(e) = fs::write(&metadata, "{}") {
        return Err(format!("Failed to write metadata.json: {}", e));
    }

    Ok(path)
}
