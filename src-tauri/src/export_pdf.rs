use std::fs;
use std::path::PathBuf;
use std::process::Command;
use std::time::Instant;

use tauri::AppHandle;
use tauri_plugin_dialog::{DialogExt, FilePath};

/// Export PDF from a temporary HTML file using DeckTape.
/// This version fixes the DeckTape/Chrome URL bug by forcing file:/// format.
#[tauri::command]
pub async fn export_pdf(
    app: AppHandle,
    htmlcontent: String,
    title: String,          // ← now used for filename
    project_dir: String,    // ← NEW: default export folder
) -> Result<String, String> {
    println!("\n[export_pdf] Starting PDF export...");

    // ------------------------------------------------------------
    // Resolve project directory path
    // ------------------------------------------------------------
    let project_dir_path = PathBuf::from(&project_dir);
    println!("[export_pdf] Project directory: {:?}", project_dir_path);

    // ------------------------------------------------------------
    // 1. Write temporary HTML file *inside project folder*
    // ------------------------------------------------------------
    let tmp_path = project_dir_path.join("ba_hs25_export_temp.html");

    fs::write(&tmp_path, &htmlcontent)
        .map_err(|e| format!("Unable to create temporary HTML file: {}", e))?;
    println!("[export_pdf] Temporary HTML at: {:?}", tmp_path);

    // ------------------------------------------------------------
    // 2. Choose output location (default folder = projectDir)
    // ------------------------------------------------------------
    let Some(output_path) = app
        .dialog()
        .file()
        .set_title("Save Presentation as PDF")
        .set_directory(&project_dir_path)       // ← Default folder
        .set_file_name(format!("{title}.pdf"))  // ← Suggested filename
        .add_filter("PDF", &["pdf"])
        .blocking_save_file()
    else {
        let _ = fs::remove_file(&tmp_path);
        return Err("Operation cancelled by user.".into());
    };

    let output_str = match &output_path {
        FilePath::Path(p) => p.display().to_string(),
        FilePath::Url(u) => u.to_string(),
    };
    println!("[export_pdf] Target PDF: {}", output_str);

    // ------------------------------------------------------------
    // 3. Locate executables bundled with Tauri
    // ------------------------------------------------------------
    let node_path = locate_node_path()
        .ok_or("Node binary not found (bundled or system).")?;
    println!("[export_pdf] Node binary: {:?}", node_path);

    let decktape_path = locate_decktape_path()
        .ok_or("Could not find decktape.js.")?;
    println!("[export_pdf] DeckTape script: {:?}", decktape_path);

    let chromium_path = locate_chromium_path()
        .ok_or("Could not locate bundled Chromium.")?;
    println!("[export_pdf] Chromium binary: {:?}", chromium_path);

    // ------------------------------------------------------------
    // 4. Convert temporary file path into a canonical file:/// URL
    // ------------------------------------------------------------
    let canonical = tmp_path
        .canonicalize()
        .map_err(|e| format!("Failed to canonicalize temporary file: {}", e))?;

    let url = format!(
        "file:///{}",
        canonical
            .to_string_lossy()
            .replace("\\", "/") // required for Windows compatibility
    );

    println!("[export_pdf] DeckTape input URL: {}", url);

    // ------------------------------------------------------------
    // 5. Run DeckTape
    // ------------------------------------------------------------
    let start = Instant::now();

    let result = Command::new(&node_path)
        .args([
            decktape_path.to_str().unwrap(),
            "reveal",
            "--chrome-path",
            chromium_path.to_str().unwrap(),
            "--chrome-arg=--headless=new",
            "--chrome-arg=--no-sandbox",
            "--chrome-arg=--disable-gpu",
            "--chrome-arg=--disable-dev-shm-usage",
            "--pause", "0",
            "--load-pause", "50",
            "--url-load-timeout", "20000",
            "--page-load-timeout", "15000",
            "--buffer-timeout", "15000",
            "--size", "1280x720",
            &url,
            &output_str,
        ])
        .output()
        .map_err(|e| format!("Failed to launch DeckTape: {}", e))?;

    println!("[export_pdf] DeckTape completed in {:?}", start.elapsed());

    // ------------------------------------------------------------
    // 6. Handle DeckTape errors
    // ------------------------------------------------------------
    if !result.status.success() {
        let stdout = String::from_utf8_lossy(&result.stdout);
        let stderr = String::from_utf8_lossy(&result.stderr);

        let _ = fs::remove_file(&tmp_path);

        return Err(format!(
            "DeckTape error.\nSTDOUT:\n{}\n\nSTDERR:\n{}",
            stdout, stderr
        ));
    }

    // Cleanup temp file
    let _ = fs::remove_file(&tmp_path);

    println!("[export_pdf] PDF successfully created: {}", output_str);

    Ok(output_str)
}

/////////////////////////////////////////////////////////////////
// Helper functions  (UNCHANGED)
/////////////////////////////////////////////////////////////////

fn locate_decktape_path() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let exe_dir = exe.parent()?;

    let candidates = [
        exe_dir.join("../Resources/_up_/node_modules/decktape/decktape.js"),
        exe_dir.join("../Resources/node_modules/decktape/decktape.js"),
        exe_dir.join("../../../node_modules/decktape/decktape.js"),
        exe_dir.join("../../node_modules/decktape/decktape.js"),
    ];

    for c in candidates {
        println!("[export_pdf] Checking DeckTape path: {:?}", c);
        if c.exists() {
            return Some(c.canonicalize().unwrap_or(c));
        }
    }

    None
}

fn locate_node_path() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let exe_dir = exe.parent()?;

    let bundled = [
        exe_dir.join("../Resources/node/bin/node"),
        exe_dir.join("../../node/bin/node"),
    ];

    for c in bundled {
        if c.exists() {
            return Some(c.canonicalize().unwrap_or(c));
        }
    }

    if let Ok(out) = Command::new("which").arg("node").output() {
        let p = String::from_utf8_lossy(&out.stdout).trim().to_string();
        if !p.is_empty() {
            return Some(PathBuf::from(p));
        }
    }

    None
}

fn locate_chromium_path() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let exe_dir = exe.parent()?;

    let candidates = [
        exe_dir.join("../Resources/chromium/mac-142.0.7444.61/chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
        exe_dir.join("../../chromium/mac-142.0.7444.61/chrome-mac-x64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
    ];

    for c in candidates {
        if c.exists() {
            return Some(c.canonicalize().unwrap_or(c));
        }
    }

    None
}
