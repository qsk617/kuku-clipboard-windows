import { AppTheme } from '../models/ClipboardRecord';

class ThemeManager {
  private currentTheme: AppTheme = AppTheme.Auto;

  applyTheme(theme: AppTheme): void {
    this.currentTheme = theme;
    
    if (theme === AppTheme.Auto) {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }

    localStorage.setItem('theme', theme);
  }

  getCurrentTheme(): AppTheme {
    const saved = localStorage.getItem('theme') as AppTheme;
    if (saved && Object.values(AppTheme).includes(saved)) {
      this.currentTheme = saved;
      return saved;
    }
    return AppTheme.Auto;
  }

  init(): void {
    const theme = this.getCurrentTheme();
    this.applyTheme(theme);

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (this.currentTheme === AppTheme.Auto) {
        document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
      }
    });
  }
}

export const themeManager = new ThemeManager();