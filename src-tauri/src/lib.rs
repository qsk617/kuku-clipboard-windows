mod models;
mod services;
mod commands;

use commands::*;
use models::{AppSettings, AppTheme};
use services::{DatabaseManager, ClipboardMonitor, HotkeyManager, PasteSimulator};
use std::sync::Arc;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let db = Arc::new(DatabaseManager::new());
    
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .manage(AppState {
            db: Mutex::new((*db).clone()),
        })
        .invoke_handler(tauri::generate_handler![
            get_records,
            get_record_by_id,
            get_favorites,
            add_to_favorites,
            remove_from_favorites,
            is_in_favorites,
            delete_record,
            get_settings,
            save_settings,
            paste_record
        ])
        .setup(|app| {
            let clipboard_monitor = ClipboardMonitor::new(Arc::clone(&db));
            clipboard_monitor.start_monitoring();

            let hotkey_manager = HotkeyManager::new();
            let settings = AppSettings::default();
            hotkey_manager.register_shortcuts(&settings).ok();

            #[cfg(debug_assertions)]
            {
                let window = app.get_webview_window("main").unwrap();
                window.open_devtools();
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}