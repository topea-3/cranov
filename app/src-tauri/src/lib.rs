use std::fs;
use std::path::PathBuf;

use serde::Serialize;

#[derive(Serialize)]
struct ChapterDto {
    path: String,
    text: String,
}

#[derive(Serialize)]
struct ProjectDto {
    title_toml: String,
    chapters: Vec<ChapterDto>,
}

#[tauri::command]
fn read_project(root: String) -> Result<ProjectDto, String> {
    let root_path = PathBuf::from(&root);
    let text_dir = root_path.join("text");
    let mut chapters = Vec::new();
    if text_dir.is_dir() {
        let mut entries = fs::read_dir(&text_dir)
            .map_err(|error| error.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|error| error.to_string())?;
        entries.sort_by_key(|entry| entry.file_name());
        for entry in entries {
            let path = entry.path();
            if path.extension().and_then(|ext| ext.to_str()) != Some("md") {
                continue;
            }
            let name = entry.file_name().to_string_lossy().to_string();
            let text = fs::read_to_string(&path).map_err(|error| error.to_string())?;
            chapters.push(ChapterDto {
                path: format!("text/{name}"),
                text,
            });
        }
    }
    let toml_path = root_path.join("cranov.toml");
    let title_toml = if toml_path.is_file() {
        fs::read_to_string(toml_path).map_err(|error| error.to_string())?
    } else {
        String::new()
    };
    Ok(ProjectDto {
        title_toml,
        chapters,
    })
}

#[tauri::command]
fn write_chapter(root: String, relative: String, text: String) -> Result<(), String> {
    let path = chapter_path(&root, &relative)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    fs::write(path, text).map_err(|error| error.to_string())
}

fn chapter_path(root: &str, relative: &str) -> Result<PathBuf, String> {
    let mut parts = relative.split('/');
    if parts.next() != Some("text") {
        return Err("章ファイルのパスが不正です".to_string());
    }
    let Some(name) = parts.next() else {
        return Err("章ファイルのパスが不正です".to_string());
    };
    if parts.next().is_some() || name.is_empty() || name.contains("..") || !name.ends_with(".md") {
        return Err("章ファイルのパスが不正です".to_string());
    }
    Ok(PathBuf::from(root).join("text").join(name))
}

const TEXLIVE_HINT: &str = "LuaLaTeX が見つかりません。TeX Live を入れ、lualatex が PATH に通っていることを確認してください。https://www.tug.org/texlive/";

#[derive(Serialize)]
struct BuildDto {
    ok: bool,
    pdf: Option<String>,
    log: String,
}

#[tauri::command]
fn write_tex(root: String, tex: String) -> Result<(), String> {
    let build = PathBuf::from(&root).join("build");
    fs::create_dir_all(&build).map_err(|error| error.to_string())?;
    fs::write(build.join("main.tex"), tex).map_err(|error| error.to_string())
}

#[tauri::command]
fn run_lualatex(root: String) -> Result<BuildDto, String> {
    let version = std::process::Command::new("lualatex")
        .arg("--version")
        .output();
    if version.is_err() {
        return Err(TEXLIVE_HINT.to_string());
    }
    let build = PathBuf::from(&root).join("build");
    let output = std::process::Command::new("lualatex")
        .current_dir(&build)
        .args(["-interaction=nonstopmode", "-halt-on-error", "main.tex"])
        .output()
        .map_err(|_| TEXLIVE_HINT.to_string())?;
    let log_path = build.join("main.log");
    let log = fs::read_to_string(&log_path)
        .unwrap_or_else(|_| String::from_utf8_lossy(&output.stdout).to_string());
    let pdf = build.join("main.pdf");
    if output.status.success() && pdf.is_file() {
        return Ok(BuildDto {
            ok: true,
            pdf: Some(pdf.to_string_lossy().to_string()),
            log: String::new(),
        });
    }
    Ok(BuildDto {
        ok: false,
        pdf: None,
        log: log_excerpt(&log),
    })
}

fn log_excerpt(log: &str) -> String {
    let matched: Vec<&str> = log
        .lines()
        .filter(|line| {
            line.starts_with('!') || line.contains("Error") || line.contains("Emergency")
        })
        .take(40)
        .collect();
    if !matched.is_empty() {
        return matched.join("\n");
    }
    let lines: Vec<&str> = log.lines().collect();
    let start = lines.len().saturating_sub(30);
    lines[start..].join("\n")
}

fn note_path(root: &str, name: &str) -> Result<PathBuf, String> {
    if name != "materials.json" && name != "links.json" {
        return Err("資料ファイルの名前が不正です".to_string());
    }
    Ok(PathBuf::from(root).join("notes").join(name))
}

#[tauri::command]
fn read_note(root: String, name: String) -> Result<String, String> {
    let path = note_path(&root, &name)?;
    if !path.is_file() {
        return Ok(String::new());
    }
    fs::read_to_string(path).map_err(|error| error.to_string())
}

#[tauri::command]
fn write_note(root: String, name: String, text: String) -> Result<(), String> {
    let path = note_path(&root, &name)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    fs::write(path, text).map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            read_project,
            write_chapter,
            write_tex,
            run_lualatex,
            read_note,
            write_note
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
