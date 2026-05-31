use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ContentType {
    Text,
    Image,
    File,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClipboardRecord {
    pub id: String,
    #[serde(rename = "type")]
    pub content_type: ContentType,
    pub content: Option<String>,
    pub image_path: Option<String>,
    pub file_paths: Option<Vec<String>>,
    pub preview: String,
    pub display_text: String,
    pub image_width: Option<u32>,
    pub image_height: Option<u32>,
    pub size: u64,
    #[serde(with = "chrono::serde::ts_seconds")]
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub source_app: Option<String>,
}

impl ClipboardRecord {
    pub fn new_text(id: &str, content: &str, source_app: Option<&str>) -> Self {
        let preview = if content.len() > 50 {
            content[..50].to_string()
        } else {
            content.to_string()
        };

        ClipboardRecord {
            id: id.to_string(),
            content_type: ContentType::Text,
            content: Some(content.to_string()),
            image_path: None,
            file_paths: None,
            preview,
            display_text: content.to_string(),
            image_width: None,
            image_height: None,
            size: content.len() as u64,
            created_at: chrono::Utc::now(),
            source_app: source_app.map(|s| s.to_string()),
        }
    }

    pub fn new_image(
        id: &str,
        image_path: &str,
        width: u32,
        height: u32,
        size: u64,
        source_app: Option<&str>,
    ) -> Self {
        let display_text = format!("截图 · {} × {}", width, height);

        ClipboardRecord {
            id: id.to_string(),
            content_type: ContentType::Image,
            content: None,
            image_path: Some(image_path.to_string()),
            file_paths: None,
            preview: "截图".to_string(),
            display_text,
            image_width: Some(width),
            image_height: Some(height),
            size,
            created_at: chrono::Utc::now(),
            source_app: source_app.map(|s| s.to_string()),
        }
    }

    pub fn new_file(
        id: &str,
        file_paths: Vec<String>,
        total_size: u64,
        source_app: Option<&str>,
    ) -> Self {
        let count = file_paths.len();
        let preview_names: Vec<String> = file_paths
            .iter()
            .take(3)
            .map(|p| {
                std::path::Path::new(p)
                    .file_name()
                    .unwrap_or_default()
                    .to_string_lossy()
                    .to_string()
            })
            .collect();

        let preview = if count > 3 {
            format!("{} 等{}个文件", preview_names.join(", "), count)
        } else {
            preview_names.join(", ")
        };

        let display_text = if count > 3 {
            format!("{} 等{}个文件", file_paths[..3].join(", "), count)
        } else {
            file_paths.join(", ")
        };

        ClipboardRecord {
            id: id.to_string(),
            content_type: ContentType::File,
            content: Some(file_paths.join("|")),
            image_path: None,
            file_paths: Some(file_paths),
            preview,
            display_text,
            image_width: None,
            image_height: None,
            size: total_size,
            created_at: chrono::Utc::now(),
            source_app: source_app.map(|s| s.to_string()),
        }
    }
}