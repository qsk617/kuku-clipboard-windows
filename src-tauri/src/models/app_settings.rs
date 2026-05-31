use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum AppTheme {
    Light,
    Dark,
    Warm,
    Auto,
}

impl AppTheme {
    pub fn display_name(&self) -> &'static str {
        match self {
            AppTheme::Light => "浅色",
            AppTheme::Dark => "深色",
            AppTheme::Warm => "暖色",
            AppTheme::Auto => "跟随系统",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum AppLanguage {
    Zh,
    En,
}

impl AppLanguage {
    pub fn display_name(&self) -> &'static str {
        match self {
            AppLanguage::Zh => "中文",
            AppLanguage::En => "English",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppSettings {
    pub language: AppLanguage,
    pub theme: AppTheme,
    pub max_history: usize,
    pub shortcut_open: String,
    pub shortcut_input: String,
    pub shortcut_settings: String,
    pub shortcut_open_modifiers: u32,
    pub shortcut_open_key: String,
    pub shortcut_settings_modifiers: u32,
    pub shortcut_settings_key: String,
    pub auto_start: bool,
    pub ignored_apps: Vec<String>,
}

impl Default for AppSettings {
    fn default() -> Self {
        AppSettings {
            language: AppLanguage::Zh,
            theme: AppTheme::Auto,
            max_history: 500,
            shortcut_open: "Alt+1".to_string(),
            shortcut_input: "Alt+1~9".to_string(),
            shortcut_settings: "Alt+`".to_string(),
            shortcut_open_modifiers: 0x0001, // Alt
            shortcut_open_key: "1".to_string(),
            shortcut_settings_modifiers: 0x0001,
            shortcut_settings_key: "`".to_string(),
            auto_start: true,
            ignored_apps: vec![
                "password-manager".to_string(),
                "security-service".to_string(),
                "1password".to_string(),
            ],
        }
    }
}