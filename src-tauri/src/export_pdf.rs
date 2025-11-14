use std::fs;
use std::path::{PathBuf};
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
    println!("[export_pdf] Starting export PDF...");

    // 1. Create temporary HTML file
    let tmp_dir = std::env::temp_dir();
    let tmp_path = tmp_dir.join("ba_hs25_export_temp.html");
    fs::write(&tmp_path, &htmlcontent)
        .map_err(|e| format!("Unable to create temporary file: {}", e))?;
    println!("Temporary HTML file created at: {:?}", tmp_path);

    // 2. Ask user where to save the PDF
    let Some(output_path) = app
        .dialog()
        .file()
        .set_title("Save as PDF")
        .add_filter("PDF", &["pdf"])
        .blocking_save_file()
    else {
        let _ = fs::remove_file(&tmp_path);
        return Err("Operation canceled by user.".into());
    };

    let output_str: String = match &output_path {
        FilePath::Path(path_buf) => path_buf.display().to_string(),
        FilePath::Url(url) => url.to_string(),
    };
    println!("Saving PDF to: {}", output_str);

    // 3. Locate Node, DeckTape, and Chromium inside the bundle
    let node_path = locate_node_path()
        .ok_or("Unable to find bundled Node binary.")?;
    println!("✅ Using Node binary at: {}", node_path.display());

    let decktape_path = locate_decktape_path()
        .ok_or("Unable to locate decktape.js inside the bundle.")?;
    println!("✅ Using DeckTape at: {}", decktape_path.display());

    let chromium_path = locate_chromium_path()
        .ok_or("Unable to locate Chromium browser inside the bundle.")?;
    println!("✅ Using Chromium binary at: {}", chromium_path.display());

    // 4. Run DeckTape with optimized and compatible flags
    let start = Instant::now();
    let result = Command::new(node_path)
        .args([
            decktape_path.to_str().unwrap(),
            "reveal",
            "--chrome-path",
            chromium_path.to_str().unwrap(),
            "--chrome-arg=--headless=new",
            "--chrome-arg=--disable-gpu",
            "--chrome-arg=--no-sandbox",
            "--chrome-arg=--disable-dev-shm-usage",
            "--pause", "0",           // No delay between slides
            "--load-pause", "10",     // Minimal initial wait
            "--url-load-timeout", "15000",  // Wait max 15s for main URL
            "--page-load-timeout", "10000", // Wait max 10s for slides
            "--buffer-timeout", "10000",    // Wait max 10s for rendering
            "--size", "1280x720",
            &format!(
                "file://{}",
                tmp_path
                    .canonicalize()
                    .map_err(|e| e.to_string())?
                    .display()
            ),
            &output_str,
        ])
        .output()
        .map_err(|e| format!("Error executing DeckTape: {}", e))?;

    println!("DeckTape completed in {:?}", start.elapsed());

    // 5. Error handling
    if !result.status.success() {
        let stdout = String::from_utf8_lossy(&result.stdout);
        let stderr = String::from_utf8_lossy(&result.stderr);
        let _ = fs::remove_file(&tmp_path);
        return Err(format!(
            "DeckTape failed.\n\nSTDOUT:\n{}\n\nSTDERR:\n{}",
            stdout, stderr
        ));
    }

    // 6. Cleanup
    let _ = fs::remove_file(&tmp_path);
    println!("PDF generated successfully: {}", output_str);
    Ok(output_str)
}

/// Locate DeckTape path inside bundle or dev environment
fn locate_decktape_path() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let exe_dir = exe.parent()?;
    let candidates = [
        exe_dir.join("../Resources/_up_/node_modules/decktape/decktape.js"),
        exe_dir.join("../Resources/node_modules/decktape/decktape.js"),
        exe_dir.join("../../node_modules/decktape/decktape.js"), // dev mode
    ];

    for candidate in candidates {
        if candidate.exists() {
            return Some(candidate.canonicalize().unwrap_or(candidate));
        }
    }
    None
}

/// Locate bundled Node binary (in Resources/node/bin/node)
fn locate_node_path() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let exe_dir = exe.parent()?;
    let candidates = [
        exe_dir.join("../Resources/node/bin/node"), // bundled node
        exe_dir.join("../../node/bin/node"),        // dev mode
    ];

    for candidate in candidates {
        if candidate.exists() {
            return Some(candidate.canonicalize().unwrap_or(candidate));
        }
    }
    None
}

/// Locate Chromium binary bundled under Resources/chromium/
fn locate_chromium_path() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let exe_dir = exe.parent()?;

    // NOTE: Update "mac-142.0.7444.61" if Puppeteer downloads a different version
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
