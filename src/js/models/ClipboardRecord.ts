export interface ClipboardRecord {
  id: string;
  type: 'text' | 'image' | 'file';
  content?: string;
  imagePath?: string;
  filePaths?: string[];
  preview: string;
  displayText: string;
  imageWidth?: number;
  imageHeight?: number;
  size: number;
  createdAt: string;
  sourceApp?: string;
}

export const ContentType = {
  Text: 'text' as const,
  Image: 'image' as const,
  File: 'file' as const
};

export type ContentType = typeof ContentType[keyof typeof ContentType];

export const RecordFilter = {
  All: 'all' as const,
  Text: 'text' as const,
  Image: 'image' as const,
  File: 'file' as const,
  Favorite: 'favorite' as const
};

export type RecordFilter = typeof RecordFilter[keyof typeof RecordFilter];

export const AppTheme = {
  Light: 'light' as const,
  Dark: 'dark' as const,
  Warm: 'warm' as const,
  Auto: 'auto' as const
};

export type AppTheme = typeof AppTheme[keyof typeof AppTheme];

export const AppLanguage = {
  Zh: 'zh' as const,
  En: 'en' as const
};

export type AppLanguage = typeof AppLanguage[keyof typeof AppLanguage];

export interface AppSettings {
  language: AppLanguage;
  theme: AppTheme;
  maxHistory: number;
  shortcutOpen: string;
  shortcutInput: string;
  shortcutSettings: string;
  shortcutOpenModifiers: number;
  shortcutOpenKey: string;
  shortcutSettingsModifiers: number;
  shortcutSettingsKey: string;
  autoStart: boolean;
  ignoredApps: string[];
}