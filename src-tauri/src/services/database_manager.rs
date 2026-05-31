use crate::models::{ClipboardRecord, ContentType, AppSettings};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

pub struct DatabaseManager {
    data_dir: PathBuf,
    images_dir: PathBuf,
    records_file: PathBuf,
    favorites_file: PathBuf,
    records: Mutex<Vec<ClipboardRecord>>,
    favorites: Mutex<Vec<ClipboardRecord>>,
}

impl DatabaseManager {
    pub fn new() -> Self {
        let data_dir = Self::get_data_directory();
        let images_dir = data_dir.join("images");
        let records_file = data_dir.join("records.json");
        let favorites_file = data_dir.join("favorites.json");

        fs::create_dir_all(&data_dir).ok();
        fs::create_dir_all(&images_dir).ok();

        let db = DatabaseManager {
            data_dir,
            images_dir,
            records_file,
            favorites_file,
            records: Mutex::new(Vec::new()),
            favorites: Mutex::new(Vec::new()),
        };

        db.migrate_old_data();
        db.load_from_disk();
        db
    }

    fn get_data_directory() -> PathBuf {
        if cfg!(target_os = "windows") {
            if let Ok(appdata) = std::env::var("APPDATA") {
                return PathBuf::from(appdata).join("KukuClipboard");
            }
        }
        
        std::env::current_dir().unwrap_or_default().join(".kukuclipboard")
    }

    fn migrate_old_data(&self) {
        #[cfg(target_os = "windows")]
        {
            if let Ok(localappdata) = std::env::var("LOCALAPPDATA") {
                let old_dir = PathBuf::from(localappdata).join("KukuClipboard");
                if old_dir.exists() && !self.records_file.exists() {
                    println!("[KukuCB] 检测到旧数据目录，开始迁移: {:?}", old_dir);
                    
                    let old_records = old_dir.join("records.json");
                    if old_records.exists() {
                        let _ = fs::copy(&old_records, &self.records_file);
                    }
                    
                    let old_favorites = old_dir.join("favorites.json");
                    if old_favorites.exists() {
                        let _ = fs::copy(&old_favorites, &self.favorites_file);
                    }
                    
                    let old_images = old_dir.join("images");
                    let _ = dircpy::copy_dir(&old_images, &self.images_dir);
                }
            }
        }
    }

    fn load_from_disk(&self) {
        if let Ok(data) = fs::read_to_string(&self.records_file) {
            if let Ok(records) = serde_json::from_str::<Vec<ClipboardRecord>>(&data) {
                *self.records.lock().unwrap() = records;
            }
        }

        if let Ok(data) = fs::read_to_string(&self.favorites_file) {
            if let Ok(favorites) = serde_json::from_str::<Vec<ClipboardRecord>>(&data) {
                *self.favorites.lock().unwrap() = favorites;
            }
        }
    }

    fn save_records(&self) {
        let records = self.records.lock().unwrap();
        if let Ok(data) = serde_json::to_string_pretty(&*records) {
            let _ = fs::write(&self.records_file, data);
        }
    }

    fn save_favorites(&self) {
        let favorites = self.favorites.lock().unwrap();
        if let Ok(data) = serde_json::to_string_pretty(&*favorites) {
            let _ = fs::write(&self.favorites_file, data);
        }
    }

    pub fn insert_record(&self, record: ClipboardRecord) {
        let mut records = self.records.lock().unwrap();
        records.insert(0, record);
        self.trim_records(&mut records);
        drop(records);
        self.save_records();
    }

    fn trim_records(&self, records: &mut Vec<ClipboardRecord>) {
        let settings = AppSettings::default();
        if records.len() > settings.max_history {
            let favorite_paths: Vec<String> = self
                .favorites
                .lock()
                .unwrap()
                .iter()
                .filter_map(|r| r.image_path.clone())
                .collect();

            for removed in records.drain(settings.max_history..) {
                if let Some(ref path) = removed.image_path {
                    if !favorite_paths.contains(path) {
                        let full_path = self.images_dir.join(path);
                        let _ = fs::remove_file(full_path);
                    }
                }
            }
        }
    }

    pub fn fetch_records(&self, limit: usize, filter: Option<ContentType>) -> Vec<ClipboardRecord> {
        let records = self.records.lock().unwrap();
        let mut result: Vec<ClipboardRecord> = if let Some(filter) = filter {
            records.iter().filter(|r| r.content_type == filter).cloned().collect()
        } else {
            records.clone()
        };
        result.truncate(limit);
        result
    }

    pub fn fetch_record_by_id(&self, id: &str) -> Option<ClipboardRecord> {
        let records = self.records.lock().unwrap();
        records.iter().find(|r| r.id == id).cloned()
    }

    pub fn is_duplicate_text(&self, content: &str) -> bool {
        let records = self.records.lock().unwrap();
        records.iter().any(|r| r.content_type == ContentType::Text && r.content.as_deref() == Some(content))
    }

    pub fn is_duplicate_image(&self, size: u64) -> bool {
        let records = self.records.lock().unwrap();
        records.iter().any(|r| r.content_type == ContentType::Image && r.size == size)
    }

    pub fn add_to_favorites(&self, record: ClipboardRecord) {
        let mut favorites = self.favorites.lock().unwrap();
        if !favorites.iter().any(|f| f.id == record.id) {
            favorites.insert(0, record);
        }
        drop(favorites);
        self.save_favorites();
    }

    pub fn remove_from_favorites(&self, id: &str) {
        let mut favorites = self.favorites.lock().unwrap();
        favorites.retain(|f| f.id != id);
        drop(favorites);
        self.save_favorites();
    }

    pub fn is_in_favorites(&self, id: &str) -> bool {
        let favorites = self.favorites.lock().unwrap();
        favorites.iter().any(|f| f.id == id)
    }

    pub fn fetch_favorites(&self, limit: usize) -> Vec<ClipboardRecord> {
        let favorites = self.favorites.lock().unwrap();
        let mut result = favorites.clone();
        result.truncate(limit);
        result
    }

    pub fn delete_record(&self, id: &str) {
        let in_favorites = self.is_in_favorites(id);
        {
            let mut records = self.records.lock().unwrap();
            if let Some(record) = records.iter().find(|r| r.id == id).cloned() {
                if let Some(ref path) = record.image_path {
                    if !in_favorites {
                        let full_path = self.images_dir.join(path);
                        let _ = fs::remove_file(full_path);
                    }
                }
                records.retain(|r| r.id != id);
            }
        }
        self.save_records();
    }

    pub fn image_full_path(&self, relative_path: &str) -> PathBuf {
        self.images_dir.join(relative_path)
    }

    pub fn save_image(&self, id: &str, data: &[u8]) -> Option<String> {
        let filename = format!("{}.png", id);
        let path = self.images_dir.join(&filename);
        fs::write(&path, data).ok()?;
        Some(filename)
    }
}