// src-tauri/src/lib.rs
// -------------------------------------------------------------
// Tauri v2 library entry point for Presenter
// Ensures appDataDir and recent.json always exist on startup,
// and provides commands to read / append recent file entries.
// Dates are now formatted in ISO 8601 with milliseconds (JS compatible).
// -------------------------------------------------------------

use tauri::Manager;
use std::fs;
use serde::{Deserialize, Serialize};
use chrono::{Utc, SecondsFormat};

mod export_pdf;
mod create_project; // ← NEW

/// Model for a recent file entry
#[derive(Serialize, Deserialize, Clone)]
struct RecentItem {
    path: String,
    last_opened: String,
}

/// Ensure that the appDataDir and recent.json exist when the app starts.
fn ensure_app_data_dir(app: &tauri::AppHandle) {
    match app.path().app_data_dir() {
        Ok(app_dir) => {
            if let Err(err) = fs::create_dir_all(&app_dir) {
                eprintln!("❌ Failed to create appDataDir: {:?}", err);
                return;
            }

            println!("📂 appDataDir ready at: {:?}", app_dir);

            let recent_file = app_dir.join("recent.json");
            if !recent_file.exists() {
                if let Err(err) = fs::write(&recent_file, "[]") {
                    eprintln!("❌ Failed to create recent.json: {:?}", err);
                } else {
                    println!("📝 Created empty recent.json at {:?}", recent_file);
                }
            } else {
                println!("✅ recent.json already exists at {:?}", recent_file);
            }
        }
        Err(err) => eprintln!("⚠️ Could not resolve appDataDir path: {:?}", err),
    }
}

/// Read all entries from recent.json
#[tauri::command]
fn read_recent_json(app: tauri::AppHandle) -> Result<String, String> {
    match app.path().app_data_dir() {
        Ok(app_dir) => {
            let path = app_dir.join("recent.json");
            match fs::read_to_string(&path) {
                Ok(text) => Ok(text),
                Err(e) => Err(format!("❌ Failed to read recent.json: {:?}", e)),
            }
        }
        Err(err) => Err(format!("⚠️ Could not resolve appDataDir path: {:?}", err)),
    }
}

/// Append a new entry to recent.json (avoids duplicates, keeps last 10)
#[tauri::command]
fn append_recent_entry(app: tauri::AppHandle, path: String) -> Result<String, String> {
    match app.path().app_data_dir() {
        Ok(app_dir) => {
            let recent_file = app_dir.join("recent.json");

            // Read current entries
            let mut list: Vec<RecentItem> = match fs::read_to_string(&recent_file) {
                Ok(content) => serde_json::from_str(&content).unwrap_or_default(),
                Err(_) => vec![],
            };

            // Remove duplicates
            list.retain(|item| item.path != path);

            // ISO8601 with milliseconds
            let now = Utc::now().to_rfc3339_opts(SecondsFormat::Millis, true);

            // Add new entry
            list.insert(
                0,
                RecentItem {
                    path: path.clone(),
                    last_opened: now,
                },
            );

            // Keep only last 5
            if list.len() > 5 {
                list.truncate(5);
            }

            // Write back
            match fs::write(&recent_file, serde_json::to_string_pretty(&list).unwrap()) {
                Ok(_) => Ok(format!("✅ Added '{}' to recent.json", path)),
                Err(e) => Err(format!("❌ Failed writing recent.json: {:?}", e)),
            }
        }
        Err(err) => Err(format!("⚠️ Could not resolve appDataDir path: {:?}", err)),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Plugins
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        // Commands (JS ↔ Rust)
        .invoke_handler(tauri::generate_handler![
            export_pdf::export_pdf,
            read_recent_json,
            append_recent_entry,
            create_project::create_project,   // ← NEW COMMAND
        ])
        // Ensure folder and file at startup
        .setup(|app| {
            ensure_app_data_dir(&app.handle());
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("❌ Error while running Tauri application");
}
