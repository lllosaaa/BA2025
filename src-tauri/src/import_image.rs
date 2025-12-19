use std::fs;
use std::path::PathBuf;

#[tauri::command]
pub fn import_image(project_dir: String, source_path: String) -> Result<String, String> {
    let assets_dir = PathBuf::from(&project_dir).join("assets");

    // Create /assets folder if missing
    if !assets_dir.exists() {
        fs::create_dir_all(&assets_dir)
            .map_err(|e| format!("Failed to create assets directory: {}", e))?;
    }

    let file_name = PathBuf::from(&source_path)
        .file_name()
        .ok_or("Invalid source file")?
        .to_string_lossy()
        .to_string();

    let target_path = assets_dir.join(&file_name);

    fs::copy(&source_path, &target_path)
        .map_err(|e| format!("Failed to copy file: {}", e))?;

    Ok(format!("assets/{}", file_name))
}
