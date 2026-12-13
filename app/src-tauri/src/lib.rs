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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![read_project, write_chapter])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
