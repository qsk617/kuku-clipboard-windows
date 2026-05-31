use crate::models::{ClipboardRecord, AppSettings, ContentType};
use crate::services::DatabaseManager;
use std::sync::Mutex;

pub struct AppState {
    pub db: Mutex<DatabaseManager>,
}

#[tauri::command]
fn get_records(state: tauri::State<'_, AppState>, limit: usize, filter: Option<String>) -> Vec<ClipboardRecord> {
    let db = state.db.lock().unwrap();
    let content_type = filter.and_then(|f| match f.as_str() {
        "text" => Some(ContentType::Text),
        "image" => Some(ContentType::Image),
        "file" => Some(ContentType::File),
        _ => None,
    });
    db.fetch_records(limit, content_type)
}

#[tauri::command]
fn get_record_by_id(state: tauri::State<'_, AppState>, id: String) -> Option<ClipboardRecord> {
    let db = state.db.lock().unwrap();
    db.fetch_record_by_id(&id)
}

#[tauri::command]
fn get_favorites(state: tauri::State<'_, AppState>, limit: usize) -> Vec<ClipboardRecord> {
    let db = state.db.lock().unwrap();
    db.fetch_favorites(limit)
}

#[tauri::command]
fn add_to_favorites(state: tauri::State<'_, AppState>, record: ClipboardRecord) -> Result<(), String> {
    let db = state.db.lock().unwrap();
    db.add_to_favorites(record);
    Ok(())
}

#[tauri::command]
fn remove_from_favorites(state: tauri::State<'_, AppState>, id: String) -> Result<(), String> {
    let db = state.db.lock().unwrap();
    db.remove_from_favorites(&id);
    Ok(())
}

#[tauri::command]
fn is_in_favorites(state: tauri::State<'_, AppState>, id: String) -> bool {
    let db = state.db.lock().unwrap();
    db.is_in_favorites(&id)
}

#[tauri::command]
fn delete_record(state: tauri::State<'_, AppState>, id: String) -> Result<(), String> {
    let db = state.db.lock().unwrap();
    db.delete_record(&id);
    Ok(())
}

#[tauri::command]
fn get_settings() -> AppSettings {
    AppSettings::default()
}

#[tauri::command]
fn save_settings(_settings: AppSettings) -> Result<(), String> {
    Ok(())
}

#[tauri::command]
fn paste_record(state: tauri::State<'_, AppState>, record: ClipboardRecord) -> Result<(), String> {
    use crate::services::paste_simulator::PasteSimulator;
    
    let db = state.db.lock().unwrap();
    let paster = PasteSimulator::new();
    paster.paste(&record, &db);
    Ok(())
}