use std::fs;
use std::path::PathBuf;

#[tauri::command]
pub fn import_image(project_dir: String, source_path: String) -> Result<String, String> {
    let images_dir = PathBuf::from(&project_dir).join("images");

    // Create /images folder if missing
    if !images_dir.exists() {
        fs::create_dir_all(&images_dir)
            .map_err(|e| format!("Failed to create images directory: {}", e))?;
    }

    let file_name = PathBuf::from(&source_path)
        .file_name()
        .ok_or("Invalid source file")?
        .to_string_lossy()
        .to_string();

    let target_path = images_dir.join(&file_name);

    fs::copy(&source_path, &target_path)
        .map_err(|e| format!("Failed to copy file: {}", e))?;

    Ok(format!("images/{}", file_name))
}
