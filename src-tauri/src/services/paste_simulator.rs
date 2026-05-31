use crate::models::ClipboardRecord;
use crate::services::database_manager::DatabaseManager;

pub struct PasteSimulator {}

impl PasteSimulator {
    pub fn new() -> Self {
        PasteSimulator {}
    }

    #[cfg(target_os = "windows")]
    pub fn paste(&self, record: &ClipboardRecord, db: &DatabaseManager) {
        unsafe {
            use winapi::um::winuser::{OpenClipboard, CloseClipboard, EmptyClipboard, SetClipboardData, CF_UNICODETEXT, GlobalAlloc, GMEM_MOVEABLE, GlobalLock, GlobalUnlock};

            if OpenClipboard(std::ptr::null_mut()) == 0 {
                return;
            }

            EmptyClipboard();

            match record.content_type {
                crate::models::ContentType::Text => {
                    if let Some(ref content) = record.content {
                        let wide: Vec<u16> = content.encode_utf16().collect();
                        wide.push(0);
                        let size = (wide.len()) * 2;
                        
                        let h_mem = GlobalAlloc(GMEM_MOVEABLE, size);
                        if !h_mem.is_null() {
                            let locked = GlobalLock(h_mem);
                            if !locked.is_null() {
                                std::ptr::copy_nonoverlapping(wide.as_ptr(), locked as *mut u16, wide.len());
                                GlobalUnlock(h_mem);
                                SetClipboardData(CF_UNICODETEXT, h_mem);
                            }
                        }
                    }
                }
                crate::models::ContentType::Image => {
                    if let Some(ref image_path) = record.image_path {
                        let full_path = db.image_full_path(image_path);
                        if let Ok(data) = std::fs::read(full_path) {
                            let h_mem = GlobalAlloc(GMEM_MOVEABLE, data.len());
                            if !h_mem.is_null() {
                                let locked = GlobalLock(h_mem);
                                if !locked.is_null() {
                                    std::ptr::copy_nonoverlapping(data.as_ptr(), locked as *mut u8, data.len());
                                    GlobalUnlock(h_mem);
                                    SetClipboardData(winapi::um::winuser::CF_DIBV5, h_mem);
                                }
                            }
                        }
                    }
                }
                _ => {}
            }

            CloseClipboard();
        }

        std::thread::sleep(std::time::Duration::from_millis(150));
        self.send_ctrl_v();
    }

    #[cfg(not(target_os = "windows"))]
    pub fn paste(&self, _record: &ClipboardRecord, _db: &DatabaseManager) {
        println!("[KukuCB] Paste not supported on this platform");
    }

    #[cfg(target_os = "windows")]
    fn send_ctrl_v(&self) {
        unsafe {
            use winapi::um::winuser::{SendInput, INPUT, KEYBDINPUT, INPUT_KEYBOARD, KEYEVENTF_KEYUP, VK_CONTROL, VK_V};
            
            let mut inputs: [INPUT; 4] = std::mem::zeroed();

            inputs[0].type_ = INPUT_KEYBOARD;
            inputs[0].u.ki_mut().wVk = VK_CONTROL;
            inputs[0].u.ki_mut().dwFlags = 0;

            inputs[1].type_ = INPUT_KEYBOARD;
            inputs[1].u.ki_mut().wVk = VK_V;
            inputs[1].u.ki_mut().dwFlags = 0;

            inputs[2].type_ = INPUT_KEYBOARD;
            inputs[2].u.ki_mut().wVk = VK_V;
            inputs[2].u.ki_mut().dwFlags = KEYEVENTF_KEYUP;

            inputs[3].type_ = INPUT_KEYBOARD;
            inputs[3].u.ki_mut().wVk = VK_CONTROL;
            inputs[3].u.ki_mut().dwFlags = KEYEVENTF_KEYUP;

            SendInput(4, inputs.as_mut_ptr(), std::mem::size_of::<INPUT>() as i32);
        }
    }
}