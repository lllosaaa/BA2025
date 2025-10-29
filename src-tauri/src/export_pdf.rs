use std::fs;
use std::process::Command;
use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, FilePath};

#[tauri::command]
pub async fn export_pdf(
    app: AppHandle,
    htmlcontent: String,
    _title: String,
) -> Result<String, String> {
    // 1️⃣ Crea file HTML temporaneo
    let tmp_dir = std::env::temp_dir();
    let tmp_path = tmp_dir.join("ba_hs25_export_temp.html");
    fs::write(&tmp_path, &htmlcontent)
        .map_err(|e| format!("Impossibile creare file temporaneo: {}", e))?;

    // 2️⃣ Mostra dialog di salvataggio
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

    // 3️⃣ Converte FilePath in String (Tauri v2)
    let output_str: String = match &output_path {
        FilePath::Path(path_buf) => path_buf.display().to_string(),
        FilePath::Url(url) => url.to_string(),
    };

    // 4️⃣ Esegui DeckTape
    let result = Command::new("npx")
        .args([
            "decktape",
            "reveal",
            &format!(
                "file://{}",
                tmp_path
                    .canonicalize()
                    .map_err(|e| format!("Errore percorso file: {}", e))?
                    .display()
            ),
            &output_str,
        ])
        .output()
        .map_err(|e| format!("Impossibile eseguire DeckTape: {}", e))?;

    // 5️⃣ Gestione errori DeckTape
    if !result.status.success() {
        let _ = fs::remove_file(&tmp_path);
        return Err(format!(
            "Errore DeckTape: {}",
            String::from_utf8_lossy(&result.stderr)
        ));
    }

    // 6️⃣ Pulisci file temporaneo
    let _ = fs::remove_file(&tmp_path);

    // 7️⃣ Restituisci percorso del PDF
    Ok(output_str)
}