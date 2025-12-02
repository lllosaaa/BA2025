use chrono::{SecondsFormat, Utc};
use mime_guess;
use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, sync::RwLock};
use tauri::Manager;

mod create_project;
mod export_pdf;
mod import_image;

// ---------------------------------------------------------
// GLOBAL project directory (used by project:// protocol)
// ---------------------------------------------------------
static PROJECT_DIR: RwLock<Option<String>> = RwLock::new(None);

/// Called from JS after opening or creating a project
#[tauri::command]
fn set_project_dir(path: String) {
    let mut guard = PROJECT_DIR.write().unwrap();
    *guard = Some(path);
}

/// A recent PROJECT entry
#[derive(Serialize, Deserialize, Clone)]
struct RecentItem {
    path: String,        // folder path
    last_opened: String, // ISO8601
}

/// Ensure appDataDir exists and recent.json is created if missing
fn ensure_app_data_dir(app: &tauri::AppHandle) {
    if let Ok(app_dir) = app.path().app_data_dir() {
        let _ = fs::create_dir_all(&app_dir);

        let recent_file = app_dir.join("recent.json");
        if !recent_file.exists() {
            let _ = fs::write(&recent_file, "[]");
        }
    }
}

/// Read backend recent.json
#[tauri::command]
fn read_recent_json(app: tauri::AppHandle) -> Result<String, String> {
    let app_dir = app.path().app_data_dir().map_err(|e| format!("{:?}", e))?;

    let path = app_dir.join("recent.json");

    fs::read_to_string(path).map_err(|e| format!("Failed reading recent.json: {:?}", e))
}

/// Append a folder path (project directory) to recent.json
#[tauri::command]
fn append_recent_entry(app: tauri::AppHandle, path: String) -> Result<String, String> {
    let app_dir = app.path().app_data_dir().map_err(|e| format!("{:?}", e))?;

    let recent_file = app_dir.join("recent.json");

    // read current list
    let mut list: Vec<RecentItem> = fs::read_to_string(&recent_file)
        .ok()
        .and_then(|t| serde_json::from_str(&t).ok())
        .unwrap_or_default();

    // ensure folder exists
    if !PathBuf::from(&path).exists() {
        return Err("Project folder does not exist.".into());
    }

    // ensure slides.md exists
    let slides = PathBuf::from(&path).join("slides.md");
    if !slides.exists() {
        return Err("slides.md not found in project folder.".into());
    }

    // remove duplicates
    list.retain(|item| item.path != path);

    // timestamp
    let now = Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true);

    // insert
    list.insert(
        0,
        RecentItem {
            path: path.clone(),
            last_opened: now,
        },
    );

    // keep only 5
    if list.len() > 5 {
        list.truncate(5);
    }

    // write back
    fs::write(&recent_file, serde_json::to_string_pretty(&list).unwrap())
        .map_err(|e| format!("Failed to write recent.json: {:?}", e))?;

    Ok("ok".into())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // ---------------------------------------------------------
        // CUSTOM PROTOCOL project://
        // ---------------------------------------------------------
        .register_uri_scheme_protocol("project", move |_app, request| {
            // Convert Uri → String
            let uri = request.uri().to_string().replace("project://", "");

            // Read global project directory
            let base_opt = PROJECT_DIR.read().unwrap().clone();
            if base_opt.is_none() {
                return tauri::http::Response::builder()
                    .status(404)
                    .body(Vec::new())
                    .unwrap();
            }

            let base = base_opt.unwrap();
            let full_path = PathBuf::from(&base).join(uri);

            match fs::read(&full_path) {
                Ok(bytes) => {
                    let mime = mime_guess::from_path(&full_path)
                        .first_or_octet_stream()
                        .essence_str()
                        .to_string();

                    tauri::http::Response::builder()
                        .header("Content-Type", mime)
                        .status(200)
                        .body(bytes)
                        .unwrap()
                }
                Err(_) => tauri::http::Response::builder()
                    .status(404)
                    .body(Vec::new())
                    .unwrap(),
            }
        })
        // Plugins
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        // Commands
        .invoke_handler(tauri::generate_handler![
            export_pdf::export_pdf,
            read_recent_json,
            append_recent_entry,
            set_project_dir, // <-- aggiunto
            create_project::create_project,
            import_image::import_image,
        ])
        .setup(|app| {
            ensure_app_data_dir(&app.handle());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Error running Tauri");
}
