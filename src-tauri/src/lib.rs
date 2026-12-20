use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::menu::{Menu, MenuBuilder, MenuItem, PredefinedMenuItem, SubmenuBuilder};
use tauri::{AppHandle, Emitter, Manager, Runtime, State};
use tauri_plugin_dialog::DialogExt;

const MAX_RECENT_FILES: usize = 10;
const RECENTS_FILENAME: &str = "recents.json";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentFileEntry {
    pub path: String,
    pub name: String,
    pub opened_at: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentFilesState {
    pub last_opened_path: Option<String>,
    pub recents: Vec<RecentFileEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OpenedMarkdownFile {
    pub path: String,
    pub name: String,
    pub content: String,
    pub state: RecentFilesState,
}

pub struct AppRecentStore(pub Mutex<RecentFilesState>);

fn recents_store_path<R: Runtime>(app: &AppHandle<R>) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data directory: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create app data directory: {e}"))?;
    Ok(dir.join(RECENTS_FILENAME))
}

fn load_recents_from_disk<R: Runtime>(app: &AppHandle<R>) -> RecentFilesState {
    let Ok(path) = recents_store_path(app) else {
        return RecentFilesState::default();
    };
    let Ok(raw) = fs::read_to_string(path) else {
        return RecentFilesState::default();
    };
    serde_json::from_str::<RecentFilesState>(&raw).unwrap_or_default()
}

fn save_recents_to_disk<R: Runtime>(
    app: &AppHandle<R>,
    state: &RecentFilesState,
) -> Result<(), String> {
    let path = recents_store_path(app)?;
    let serialized = serde_json::to_string_pretty(state)
        .map_err(|e| format!("Failed to serialize recent files state: {e}"))?;
    fs::write(path, serialized).map_err(|e| format!("Failed to persist recent files state: {e}"))
}

fn file_display_name(path: &str) -> String {
    Path::new(path)
        .file_name()
        .and_then(|s| s.to_str())
        .map(|s| s.to_string())
        .unwrap_or_else(|| path.to_string())
}

fn fallback_timestamp() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    format!("{secs}")
}

fn record_path_in_state(
    state: &mut RecentFilesState,
    path: &str,
    opened_at: Option<String>,
) -> String {
    let name = file_display_name(path);
    let stamp = opened_at.unwrap_or_else(fallback_timestamp);
    state.recents.retain(|entry| entry.path != path);
    state.recents.insert(
        0,
        RecentFileEntry {
            path: path.to_string(),
            name: name.clone(),
            opened_at: stamp,
        },
    );
    if state.recents.len() > MAX_RECENT_FILES {
        state.recents.truncate(MAX_RECENT_FILES);
    }
    state.last_opened_path = Some(path.to_string());
    name
}

fn format_recent_menu_label(entry: &RecentFileEntry) -> String {
    let parent = Path::new(&entry.path)
        .parent()
        .and_then(|p| p.file_name())
        .and_then(|s| s.to_str());
    match parent {
        Some(dir) if !dir.is_empty() => format!("{} — {}", entry.name, dir),
        _ => entry.name.clone(),
    }
}

fn build_app_menu<R: Runtime>(
    app: &AppHandle<R>,
    state: &RecentFilesState,
) -> tauri::Result<Menu<R>> {
    let new_board_item = MenuItem::with_id(
        app,
        "file-new-board",
        "New Board…",
        true,
        Some("CmdOrCtrl+N"),
    )?;
    let open_item = MenuItem::with_id(
        app,
        "file-open",
        "Open Markdown File…",
        true,
        Some("CmdOrCtrl+O"),
    )?;
    let save_item = MenuItem::with_id(app, "file-save", "Save", true, Some("CmdOrCtrl+S"))?;
    let save_as_item = MenuItem::with_id(
        app,
        "file-save-as",
        "Save As…",
        true,
        Some("CmdOrCtrl+Shift+S"),
    )?;

    let mut recent_builder = SubmenuBuilder::new(app, "Open Recent");
    if state.recents.is_empty() {
        let empty_item = MenuItem::with_id(
            app,
            "recent-empty",
            "No Recent Files",
            false,
            None::<&str>,
        )?;
        recent_builder = recent_builder.item(&empty_item);
    } else {
        for (index, entry) in state.recents.iter().enumerate() {
            let label = format_recent_menu_label(entry);
            let item = MenuItem::with_id(
                app,
                format!("recent-open:{index}"),
                label,
                true,
                None::<&str>,
            )?;
            recent_builder = recent_builder.item(&item);
        }
        let clear_item = MenuItem::with_id(
            app,
            "recent-clear",
            "Clear Recent Files",
            true,
            None::<&str>,
        )?;
        recent_builder = recent_builder.separator().item(&clear_item);
    }
    let recent_submenu = recent_builder.build()?;

    let quit_item = PredefinedMenuItem::quit(app, Some("Quit Accord"))?;

    let file_submenu = SubmenuBuilder::new(app, "File")
        .item(&new_board_item)
        .item(&open_item)
        .item(&recent_submenu)
        .separator()
        .item(&save_item)
        .item(&save_as_item)
        .separator()
        .item(&quit_item)
        .build()?;

    let undo_item = PredefinedMenuItem::undo(app, None)?;
    let redo_item = PredefinedMenuItem::redo(app, None)?;
    let cut_item = PredefinedMenuItem::cut(app, None)?;
    let copy_item = PredefinedMenuItem::copy(app, None)?;
    let paste_item = PredefinedMenuItem::paste(app, None)?;
    let select_all_item = PredefinedMenuItem::select_all(app, None)?;

    let edit_submenu = SubmenuBuilder::new(app, "Edit")
        .item(&undo_item)
        .item(&redo_item)
        .separator()
        .item(&cut_item)
        .item(&copy_item)
        .item(&paste_item)
        .separator()
        .item(&select_all_item)
        .build()?;

    MenuBuilder::new(app)
        .item(&file_submenu)
        .item(&edit_submenu)
        .build()
}

fn refresh_menu<R: Runtime>(app: &AppHandle<R>, state: &RecentFilesState) {
    if let Ok(menu) = build_app_menu(app, state) {
        let _ = app.set_menu(menu);
    }
}

fn update_window_title<R: Runtime>(app: &AppHandle<R>, file_name: Option<&str>) {
    if let Some(window) = app.get_webview_window("main") {
        let title = match file_name {
            Some(name) => format!("Accord — {name}"),
            None => "Accord — Relationship Dashboard".to_string(),
        };
        let _ = window.set_title(&title);
    }
}

#[tauri::command]
fn get_recent_state(store: State<'_, AppRecentStore>) -> Result<RecentFilesState, String> {
    let guard = store
        .0
        .lock()
        .map_err(|_| "Failed to lock recent files store".to_string())?;
    Ok(guard.clone())
}

#[tauri::command]
fn read_markdown_file(
    app: AppHandle,
    store: State<'_, AppRecentStore>,
    path: String,
    opened_at: Option<String>,
) -> Result<OpenedMarkdownFile, String> {
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Could not read file '{}': {e}", path))?;

    let mut guard = store
        .0
        .lock()
        .map_err(|_| "Failed to lock recent files store".to_string())?;
    let name = record_path_in_state(&mut guard, &path, opened_at);
    let snapshot = guard.clone();
    drop(guard);

    save_recents_to_disk(&app, &snapshot)?;
    refresh_menu(&app, &snapshot);
    update_window_title(&app, Some(&name));

    Ok(OpenedMarkdownFile {
        path,
        name,
        content,
        state: snapshot,
    })
}

#[tauri::command]
fn write_markdown_file(
    app: AppHandle,
    store: State<'_, AppRecentStore>,
    path: String,
    content: String,
    opened_at: Option<String>,
) -> Result<RecentFilesState, String> {
    fs::write(&path, content).map_err(|e| format!("Could not write file '{}': {e}", path))?;

    let mut guard = store
        .0
        .lock()
        .map_err(|_| "Failed to lock recent files store".to_string())?;
    let name = record_path_in_state(&mut guard, &path, opened_at);
    let snapshot = guard.clone();
    drop(guard);

    save_recents_to_disk(&app, &snapshot)?;
    refresh_menu(&app, &snapshot);
    update_window_title(&app, Some(&name));

    Ok(snapshot)
}

#[tauri::command]
async fn pick_open_markdown_file(
    app: AppHandle,
    store: State<'_, AppRecentStore>,
    opened_at: Option<String>,
) -> Result<Option<OpenedMarkdownFile>, String> {
    let picked = app
        .dialog()
        .file()
        .set_title("Open Relationship Dashboard Markdown")
        .add_filter("Markdown", &["md", "markdown", "txt"])
        .blocking_pick_file();

    let Some(file_path) = picked else {
        return Ok(None);
    };

    let path_buf = file_path
        .into_path()
        .map_err(|e| format!("Invalid selected file path: {e}"))?;
    let path_str = path_buf.to_string_lossy().to_string();
    let content = fs::read_to_string(&path_buf)
        .map_err(|e| format!("Could not read file '{}': {e}", path_str))?;

    let mut guard = store
        .0
        .lock()
        .map_err(|_| "Failed to lock recent files store".to_string())?;
    let name = record_path_in_state(&mut guard, &path_str, opened_at);
    let snapshot = guard.clone();
    drop(guard);

    save_recents_to_disk(&app, &snapshot)?;
    refresh_menu(&app, &snapshot);
    update_window_title(&app, Some(&name));

    Ok(Some(OpenedMarkdownFile {
        path: path_str,
        name,
        content,
        state: snapshot,
    }))
}

#[tauri::command]
async fn pick_save_markdown_file(
    app: AppHandle,
    store: State<'_, AppRecentStore>,
    suggested_name: String,
    content: String,
    opened_at: Option<String>,
) -> Result<Option<OpenedMarkdownFile>, String> {
    let default_name = if suggested_name.ends_with(".md") {
        suggested_name
    } else {
        format!("{suggested_name}.md")
    };

    let picked = app
        .dialog()
        .file()
        .set_title("Save Relationship Dashboard Markdown")
        .set_file_name(&default_name)
        .add_filter("Markdown", &["md"])
        .blocking_save_file();

    let Some(file_path) = picked else {
        return Ok(None);
    };

    let path_buf = file_path
        .into_path()
        .map_err(|e| format!("Invalid save file path: {e}"))?;
    let path_str = path_buf.to_string_lossy().to_string();

    fs::write(&path_buf, &content)
        .map_err(|e| format!("Could not save file '{}': {e}", path_str))?;

    let mut guard = store
        .0
        .lock()
        .map_err(|_| "Failed to lock recent files store".to_string())?;
    let name = record_path_in_state(&mut guard, &path_str, opened_at);
    let snapshot = guard.clone();
    drop(guard);

    save_recents_to_disk(&app, &snapshot)?;
    refresh_menu(&app, &snapshot);
    update_window_title(&app, Some(&name));

    Ok(Some(OpenedMarkdownFile {
        path: path_str,
        name,
        content,
        state: snapshot,
    }))
}

#[tauri::command]
fn remove_recent_file(
    app: AppHandle,
    store: State<'_, AppRecentStore>,
    path: String,
) -> Result<RecentFilesState, String> {
    let mut guard = store
        .0
        .lock()
        .map_err(|_| "Failed to lock recent files store".to_string())?;
    guard.recents.retain(|entry| entry.path != path);
    if guard.last_opened_path.as_deref() == Some(path.as_str()) {
        guard.last_opened_path = guard.recents.first().map(|e| e.path.clone());
    }
    let snapshot = guard.clone();
    drop(guard);

    save_recents_to_disk(&app, &snapshot)?;
    refresh_menu(&app, &snapshot);

    Ok(snapshot)
}

#[tauri::command]
fn clear_recent_files(
    app: AppHandle,
    store: State<'_, AppRecentStore>,
) -> Result<RecentFilesState, String> {
    let mut guard = store
        .0
        .lock()
        .map_err(|_| "Failed to lock recent files store".to_string())?;
    guard.recents.clear();
    guard.last_opened_path = None;
    let snapshot = guard.clone();
    drop(guard);

    save_recents_to_disk(&app, &snapshot)?;
    refresh_menu(&app, &snapshot);

    Ok(snapshot)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let handle = app.handle().clone();
            let initial_state = load_recents_from_disk(&handle);
            let menu = build_app_menu(&handle, &initial_state)?;
            app.set_menu(menu)?;

            if let Some(last_path) = initial_state.last_opened_path.as_deref() {
                let name = file_display_name(last_path);
                update_window_title(&handle, Some(&name));
            }

            app.manage(AppRecentStore(Mutex::new(initial_state)));

            Ok(())
        })
        .on_menu_event(|app_handle, event| {
            let id = event.id().as_ref();
            match id {
                "file-new-board" => {
                    let _ = app_handle.emit("menu-file-new-board", ());
                }
                "file-open" => {
                    let _ = app_handle.emit("menu-file-open", ());
                }
                "file-save" => {
                    let _ = app_handle.emit("menu-file-save", ());
                }
                "file-save-as" => {
                    let _ = app_handle.emit("menu-file-save-as", ());
                }
                "recent-clear" => {
                    if let Some(store) = app_handle.try_state::<AppRecentStore>() {
                        if let Ok(mut guard) = store.0.lock() {
                            guard.recents.clear();
                            guard.last_opened_path = None;
                            let snapshot = guard.clone();
                            drop(guard);
                            let _ = save_recents_to_disk(app_handle, &snapshot);
                            refresh_menu(app_handle, &snapshot);
                            let _ = app_handle.emit("menu-recents-updated", snapshot);
                        }
                    }
                }
                other if other.starts_with("recent-open:") => {
                    if let Ok(index) = other["recent-open:".len()..].parse::<usize>() {
                        if let Some(store) = app_handle.try_state::<AppRecentStore>() {
                            let maybe_path = store
                                .0
                                .lock()
                                .ok()
                                .and_then(|guard| guard.recents.get(index).map(|e| e.path.clone()));
                            if let Some(path) = maybe_path {
                                let _ = app_handle.emit("menu-open-recent", path);
                            }
                        }
                    }
                }
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_recent_state,
            read_markdown_file,
            write_markdown_file,
            pick_open_markdown_file,
            pick_save_markdown_file,
            remove_recent_file,
            clear_recent_files,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Accord desktop application");
}
