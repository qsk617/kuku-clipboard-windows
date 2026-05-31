import { AppLanguage } from '../models/ClipboardRecord';

const i18nTable: Record<string, Record<AppLanguage, string>> = {
  "filter.all": { [AppLanguage.Zh]: "全部", [AppLanguage.En]: "All" },
  "filter.text": { [AppLanguage.Zh]: "文本", [AppLanguage.En]: "Text" },
  "filter.image": { [AppLanguage.Zh]: "图片", [AppLanguage.En]: "Image" },
  "filter.file": { [AppLanguage.Zh]: "文件", [AppLanguage.En]: "File" },
  "filter.favorite": { [AppLanguage.Zh]: "常用语", [AppLanguage.En]: "Favorites" },
  
  "shortcuts.title": { [AppLanguage.Zh]: "快捷键", [AppLanguage.En]: "Shortcuts" },
  "shortcuts.open_window": { [AppLanguage.Zh]: "打开历史记录窗口", [AppLanguage.En]: "Open History Window" },
  "shortcuts.open_settings": { [AppLanguage.Zh]: "打开设置窗口", [AppLanguage.En]: "Open Settings" },
  "shortcuts.select_paste": { [AppLanguage.Zh]: "选择并粘贴记录", [AppLanguage.En]: "Select & Paste Record" },
  "shortcuts.recording": { [AppLanguage.Zh]: "按下快捷键...", [AppLanguage.En]: "Press shortcut..." },
  "shortcuts.click_to_set": { [AppLanguage.Zh]: "点击设置快捷键", [AppLanguage.En]: "Click to set shortcut" },
  "shortcuts.conflict_title": { [AppLanguage.Zh]: "快捷键冲突", [AppLanguage.En]: "Shortcut Conflict" },
  "shortcuts.conflict_message": { [AppLanguage.Zh]: "快捷键 %s 已被其他应用占用，是否强制设置？\n强制设置可能导致原有快捷键失效。", [AppLanguage.En]: "Shortcut %s is used by another app. Force set?\nThis may disable the original shortcut." },
  "shortcuts.force_set": { [AppLanguage.Zh]: "强制设置", [AppLanguage.En]: "Force Set" },

  "settings.module_shortcuts": { [AppLanguage.Zh]: "快捷键", [AppLanguage.En]: "Shortcuts" },
  "settings.module_other": { [AppLanguage.Zh]: "其它", [AppLanguage.En]: "Other" },

  "other.auto_start": { [AppLanguage.Zh]: "开机自动启动", [AppLanguage.En]: "Launch at Login" },
  "other.auto_start_desc": { [AppLanguage.Zh]: "登录时自动启动库库剪切板", [AppLanguage.En]: "Launch KukuClipboard on login" },
  "other.theme": { [AppLanguage.Zh]: "主题", [AppLanguage.En]: "Theme" },
  "other.language": { [AppLanguage.Zh]: "语言", [AppLanguage.En]: "Language" },
  "other.accessibility": { [AppLanguage.Zh]: "辅助功能权限", [AppLanguage.En]: "Accessibility Permission" },
  "other.accessibility_desc": { [AppLanguage.Zh]: "用于将文本直接粘贴到目标应用，无需切换焦点", [AppLanguage.En]: "Used to paste text directly into target apps without switching focus" },
  "other.accessibility_granted": { [AppLanguage.Zh]: "已授权", [AppLanguage.En]: "Granted" },
  "other.accessibility_denied": { [AppLanguage.Zh]: "未授权", [AppLanguage.En]: "Denied" },
  "other.check": { [AppLanguage.Zh]: "检测", [AppLanguage.En]: "Check" },
  "other.go_authorize": { [AppLanguage.Zh]: "前往授权", [AppLanguage.En]: "Authorize" },
  "other.ignored_apps": { [AppLanguage.Zh]: "忽略应用", [AppLanguage.En]: "Ignored Apps" },
  "other.ignored_apps_desc": { [AppLanguage.Zh]: "以下应用的剪切板内容不会被记录", [AppLanguage.En]: "Clipboard content from these apps will not be recorded" },
  "other.add_app": { [AppLanguage.Zh]: "添加应用", [AppLanguage.En]: "Add App" },

  "confirm.cancel": { [AppLanguage.Zh]: "取消", [AppLanguage.En]: "Cancel" },

  "record.chars": { [AppLanguage.Zh]: "%d字", [AppLanguage.En]: "%d chars" },
  "record.no_preview": { [AppLanguage.Zh]: "暂无预览", [AppLanguage.En]: "No Preview" },
  "record.more_files": { [AppLanguage.Zh]: "... 等 %d 个文件", [AppLanguage.En]: "... and %d more files" },

  "preview.add_favorite": { [AppLanguage.Zh]: "添加常用语", [AppLanguage.En]: "Add to Favorites" },
  "preview.remove_favorite": { [AppLanguage.Zh]: "移除常用语", [AppLanguage.En]: "Remove from Favorites" },
  "preview.copy_filename": { [AppLanguage.Zh]: "复制文件名", [AppLanguage.En]: "Copy Filename" },
  "preview.copy_path": { [AppLanguage.Zh]: "复制路径", [AppLanguage.En]: "Copy Path" },
  "preview.trim_whitespace": { [AppLanguage.Zh]: "过滤头尾空白符", [AppLanguage.En]: "Trim Whitespace" },

  "image.unavailable": { [AppLanguage.Zh]: "图片不可用", [AppLanguage.En]: "Image Unavailable" },

  "menu.open_history": { [AppLanguage.Zh]: "打开历史记录", [AppLanguage.En]: "Open History" },
  "menu.settings": { [AppLanguage.Zh]: "设置", [AppLanguage.En]: "Settings" },
  "menu.quit": { [AppLanguage.Zh]: "退出", [AppLanguage.En]: "Quit" },

  "window.settings": { [AppLanguage.Zh]: "设置", [AppLanguage.En]: "Settings" },

  "theme.light": { [AppLanguage.Zh]: "浅色", [AppLanguage.En]: "Light" },
  "theme.dark": { [AppLanguage.Zh]: "深色", [AppLanguage.En]: "Dark" },
  "theme.warm": { [AppLanguage.Zh]: "暖色", [AppLanguage.En]: "Warm" },
  "theme.auto": { [AppLanguage.Zh]: "跟随系统", [AppLanguage.En]: "System" },
  "language.zh": { [AppLanguage.Zh]: "中文", [AppLanguage.En]: "中文" },
  "language.en": { [AppLanguage.Zh]: "English", [AppLanguage.En]: "English" },
};

class Localization {
  private language: AppLanguage = AppLanguage.Zh;

  init(): void {
    const saved = localStorage.getItem('language') as AppLanguage;
    if (saved && Object.values(AppLanguage).includes(saved)) {
      this.language = saved;
    }
  }

  switchLanguage(lang: AppLanguage): void {
    this.language = lang;
    localStorage.setItem('language', lang);
    window.dispatchEvent(new CustomEvent('language-changed'));
  }

  getLanguage(): AppLanguage {
    return this.language;
  }

  tr(key: string, ...args: (string | number)[]): string {
    const table = i18nTable[key];
    if (!table) return key;

    let text = table[this.language] || key;

    args.forEach((arg, index) => {
      text = text.replace(`%${index + 1}$d`, String(arg)).replace(`%s`, String(arg));
    });

    return text;
  }
}

export const localization = new Localization();