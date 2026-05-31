use crate::models::{ClipboardRecord, ContentType, AppSettings};
use crate::services::database_manager::DatabaseManager;
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;

pub struct ClipboardMonitor {
    db: Arc<DatabaseManager>,
    last_sequence: Mutex<u64>,
}

impl ClipboardMonitor {
    pub fn new(db: Arc<DatabaseManager>) -> Self {
        ClipboardMonitor {
            db,
            last_sequence: Mutex::new(0),
        }
    }

    #[cfg(target_os = "windows")]
    pub fn start_monitoring(&self) {
        let db = Arc::clone(&self.db);
        let last_sequence = Arc::new(Mutex::new(0u64));

        thread::spawn(move || {
            println!("[KukuCB] ClipboardMonitor started (Windows)");
            
            loop {
                thread::sleep(Duration::from_millis(300));
                
                unsafe {
                    let result = winapi::um::winuser::GetClipboardSequenceNumber();
                    let mut seq = last_sequence.lock().unwrap();
                    
                    if result != *seq {
                        *seq = result;
                        drop(seq);
                        check_clipboard_change(&db);
                    }
                }
            }
        });
    }

    #[cfg(not(target_os = "windows"))]
    pub fn start_monitoring(&self) {
        println!("[KukuCB] ClipboardMonitor not supported on this platform");
    }
}

#[cfg(target_os = "windows")]
unsafe fn check_clipboard_change(db: &DatabaseManager) {
    use winapi::um::winuser::{OpenClipboard, CloseClipboard, GetClipboardData, CF_UNICODETEXT, CF_HDROP, CF_BITMAP, CF_DIBV5, GlobalLock, GlobalUnlock, GlobalSize, EnumFileNames, DragQueryFileW};
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStrExt;

    if OpenClipboard(std::ptr::null_mut()) == 0 {
        return;
    }

    if let Some(source_app) = get_foreground_window_app() {
        let settings = AppSettings::default();
        if settings.ignored_apps.contains(&source_app) {
            println!("[KukuCB] Ignored app: {}", source_app);
            CloseClipboard();
            return;
        }
    }

    let mut handled = false;

    if !handled {
        let h_bitmap = GetClipboardData(CF_DIBV5);
        if !h_bitmap.is_null() {
            handle_image(db);
            handled = true;
        }
    }

    if !handled {
        let h_drop = GetClipboardData(CF_HDROP);
        if !h_drop.is_null() {
            handle_files(db, h_drop as *const _);
            handled = true;
        }
    }

    if !handled {
        let h_text = GetClipboardData(CF_UNICODETEXT);
        if !h_text.is_null() {
            let locked = GlobalLock(h_text);
            if !locked.is_null() {
                let text_ptr = locked as *const u16;
                let size = GlobalSize(h_text) as usize / 2 - 1;
                if size > 0 && size < 10_000_000 {
                    let slice = std::slice::from_raw_parts(text_ptr, size);
                    let text = OsString::from_wide(slice).to_string_lossy().into_owned();
                    
                    if !text.is_empty() {
                        handle_text(db, &text);
                        handled = true;
                    }
                }
                GlobalUnlock(h_text);
            }
        }
    }

    CloseClipboard();
}

#[cfg(target_os = "windows")]
fn get_foreground_window_app() -> Option<String> {
    unsafe {
        use winapi::um::winuser::GetForegroundWindow;
        use winapi::um::winnt::HANDLE;
        
        let hwnd = GetForegroundWindow();
        if hwnd.is_null() {
            return None;
        }
        
        None
    }
}

#[cfg(target_os = "windows")]
unsafe fn handle_text(db: &DatabaseManager, text: &str) {
    if db.is_duplicate_text(text) {
        return;
    }

    let id = uuid::Uuid::new_v4().to_string();
    let record = ClipboardRecord::new_text(&id, text, None);
    
    println!("[KukuCB] Text detected: {} chars", text.len());
    db.insert_record(record);
}

#[cfg(target_os = "windows")]
unsafe fn handle_image(db: &DatabaseManager) {
    use winapi::um::winuser::{GetClipboardData, CF_DIBV5, GlobalLock, GlobalSize, GlobalUnlock};
    use winapi::um::wingdi::{BITMAPINFOHEADER, DIBRGB_COLORS, GetDIBits};

    let h_dib = GetClipboardData(CF_DIBV5);
    if h_dib.is_null() { return; }

    let dib_data = GlobalLock(h_dib);
    if dib_data.is_null() { 
        GlobalUnlock(h_dib);
        return; 
    }

    let size = GlobalSize(h_dib) as u64;
    
    if db.is_duplicate_image(size) {
        GlobalUnlock(h_dib);
        return;
    }

    let id = uuid::Uuid::new_v4().to_string();
    let data_slice = std::slice::from_raw_parts(dib_data as *const u8, size as usize);
    let data: Vec<u8> = data_slice.to_vec();

    GlobalUnlock(h_dib);

    if let Some(filename) = db.save_image(&id, &data) {
        let record = ClipboardRecord::new_image(&id, &filename, 0, 0, size, None);
        println!("[KukuCB] Image detected: {} bytes", size);
        db.insert_record(record);
    }
}

#[cfg(target_os = "windows")]
unsafe fn handle_files(db: &DatabaseManager, h_drop: *const winapi::shared::minwindef::__some_anonymous_struct_2) {
    use winapi::um::shellapi::DragQueryFileW;
    use std::ffi::OsString;
    use std::os::windows::ffi::OsStrExt;

    let file_count = DragQueryFileW(h_drop, 0xFFFFFFFF, std::ptr::null_mut(), 0);
    if file_count == 0 || file_count > 100 { return; }

    let mut paths: Vec<String> = Vec::new();
    let mut total_size: u64 = 0;

    for i in 0..file_count {
        let len = DragQueryFileW(h_drop, i, std::ptr::null_mut(), 0);
        if len == 0 { continue; }

        let mut buf: Vec<u16> = vec![0; (len + 1) as usize];
        DragQueryFileW(h_drop, i, buf.as_mut_ptr(), len + 1);

        let path = OsString::from_wide(&buf).to_string_lossy().into_owned();
        
        if let Ok(metadata) = std::fs::metadata(&path) {
            total_size += metadata.len();
        }
        
        paths.push(path);
    }

    if paths.is_empty() { return; }

    let paths_string = paths.join("|");
    if db.is_duplicate_text(&paths_string) { return; }

    let id = uuid::Uuid::new_v4().to_string();
    let record = ClipboardRecord::new_file(&id, paths, total_size, None);
    
    println!("[KukuCB] Files detected: {} files", file_count);
    db.insert_record(record);
}