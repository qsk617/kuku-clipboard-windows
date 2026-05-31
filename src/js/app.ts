import { QuickInputView } from './views/QuickInputView';
import { SettingsView } from './views/SettingsView';
import { themeManager } from './services/ThemeManager';
import { localization } from './services/Localization';

class KukuClipboardApp {
  private appContainer: HTMLElement;
  private quickInputView: QuickInputView | null = null;
  private settingsView: SettingsView | null = null;
  private currentWindow: 'quick' | 'settings' | null = null;

  constructor() {
    this.appContainer = document.getElementById('app')!;
    this.init();
  }

  private init(): void {
    console.log('[KukuClipboard] Initializing application...');
    
    themeManager.init();
    localization.init();
    
    this.setupGlobalEventListeners();
    
    console.log('[KukuClipboard] Application initialized');
  }

  private setupGlobalEventListeners(): void {
    // Listen for Tauri events
    if (window.__TAURI__) {
      import('@tauri-apps/api/event').then(({ listen }) => {
        listen('open-quick-window', () => {
          this.showQuickInputWindow();
        });

        listen('open-settings-window', () => {
          this.showSettingsWindow();
        });

        listen('close-window', () => {
          this.closeCurrentWindow();
        });
      }).catch(err => {
        console.error('[KukuClipboard] Failed to setup event listeners:', err);
      });
    }

    // Keyboard shortcuts (fallback)
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.key === '1') {
        e.preventDefault();
        this.toggleQuickInputWindow();
      } else if (e.altKey && e.key === '`') {
        e.preventDefault();
        this.toggleSettingsWindow();
      }
    });
  }

  public showQuickInputWindow(): void {
    if (this.currentWindow === 'quick') {
      this.closeCurrentWindow();
      return;
    }

    this.closeCurrentWindow();
    this.currentWindow = 'quick';

    this.appContainer.style.display = 'block';
    this.quickInputView = new QuickInputView(this.appContainer);

    this.quickInputView.onSelect = (record) => {
      this.handlePaste(record);
    };

    this.quickInputView.onClose = () => {
      this.closeCurrentWindow();
    };

    console.log('[KukuClipboard] Quick input window shown');
  }

  public showSettingsWindow(): void {
    if (this.currentWindow === 'settings') {
      this.closeCurrentWindow();
      return;
    }

    this.closeCurrentWindow();
    this.currentWindow = 'settings';

    this.appContainer.style.display = 'block';
    this.settingsView = new SettingsView(this.appContainer);

    console.log('[KukuClipboard] Settings window shown');
  }

  public closeCurrentWindow(): void {
    if (this.quickInputView) {
      this.quickInputView.destroy();
      this.quickInputView = null;
    }

    if (this.settingsView) {
      this.settingsView.destroy();
      this.settingsView = null;
    }

    this.currentWindow = null;
    this.appContainer.innerHTML = '';
    this.appContainer.style.display = 'none';

    console.log('[KukuClipboard] Window closed');
  }

  private toggleQuickInputWindow(): void {
    if (this.currentWindow === 'quick') {
      this.closeCurrentWindow();
    } else {
      this.showQuickInputWindow();
    }
  }

  private toggleSettingsWindow(): void {
    if (this.currentWindow === 'settings') {
      this.closeCurrentWindow();
    } else {
      this.showSettingsWindow();
    }
  }

  private async handlePaste(record: import('./models/ClipboardRecord').ClipboardRecord): Promise<void> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      
      this.closeCurrentWindow();
      
      await invoke('paste_record', { record });
      
      console.log('[KukuClipboard] Pasted record:', record.id);
    } catch (error) {
      console.error('[KukuClipboard] Failed to paste:', error);
    }
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.kukuApp = new KukuClipboardApp();
});

declare global {
  interface Window {
    kukuApp: KukuClipboardApp;
  }
}