use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::Instant;
use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, FilePath};

#[tauri::command]
pub async fn export_pdf(
    app: AppHandle,
    htmlcontent: String,
    _title: String,
) -> Result<String, String> {
    println!("🧾 [export_pdf] Avvio esportazione PDF...");

    // create temporary HTML file
    let tmp_dir = std::env::temp_dir();
    let tmp_path = tmp_dir.join("ba_hs25_export_temp.html");
    fs::write(&tmp_path, &htmlcontent)
        .map_err(|e| format!("Impossibile creare file temporaneo: {}", e))?;
    println!("📄 File HTML temporaneo: {:?}", tmp_path);

    // show save file dialog
    let Some(output_path) = app
        .dialog()
        .file()
        .set_title("Salva come PDF")
        .add_filter("PDF", &["pdf"])
        .blocking_save_file()
    else {
        let _ = fs::remove_file(&tmp_path);
        return Err("Operazione annullata dall'utente.".into());
    };

    // convert FilePath to String
    let output_str: String = match &output_path {
        FilePath::Path(path_buf) => path_buf.display().to_string(),
        FilePath::Url(url) => url.to_string(),
    };
    println!("💾 Salvataggio PDF in: {}", output_str);

    // find decktape.js path
    let decktape_path = find_decktape_path()
        .ok_or("Impossibile trovare decktape.js in node_modules.")?;
    println!("🧩 Percorso DeckTape: {}", decktape_path.display());

    // execute decktape command locally
    let start = Instant::now();
    let result = Command::new("node")
    .args([
        decktape_path.to_str().unwrap(),
        "reveal",
        &format!(
            "file://{}",
            tmp_path
                .canonicalize()
                .map_err(|e| e.to_string())?  
                .display()
        ),
        &output_str,
        "--no-fragments",
        "--pause", "0",
        "--load-pause", "50",
        "--size", "1280x720",
    ])
    .output()
    .map_err(|e| format!("Errore eseguendo DeckTape: {}", e))?;


    println!("⏱️ DeckTape completato in {:?}", start.elapsed());

    // error handling
    if !result.status.success() {
        let _ = fs::remove_file(&tmp_path);
        return Err(format!(
            "Errore DeckTape: {}",
            String::from_utf8_lossy(&result.stderr)
        ));
    }

    // cleanup temporary file
    let _ = fs::remove_file(&tmp_path);

    println!("✅ PDF generato con successo: {}", output_str);
    Ok(output_str)
}

/// Find decktape.js path in dev or build mode
fn find_decktape_path() -> Option<PathBuf> {
    let root_path = Path::new("../node_modules/decktape/decktape.js");
    if root_path.exists() {
        return Some(root_path.to_path_buf());
    }
    let local_path = Path::new("node_modules/decktape/decktape.js");
    if local_path.exists() {
        return Some(local_path.to_path_buf());
    }

    None
}

