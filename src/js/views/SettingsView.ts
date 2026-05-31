import { AppSettings, AppTheme, AppLanguage } from '../models/ClipboardRecord';
import { localization } from '../services/Localization';
import { themeManager } from '../services/ThemeManager';

enum SettingsModule {
  Shortcuts = 'shortcuts',
  Other = 'other'
}

export class SettingsView {
  private container: HTMLElement;
  private selectedModule: SettingsModule = SettingsModule.Shortcuts;
  private settings: AppSettings;
  private recordingField: string | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
    this.settings = this.loadSettings();
    this.render();
    this.setupEventListeners();
  }

  private loadSettings(): AppSettings {
    return {
      language: (localStorage.getItem('language') as AppLanguage) || AppLanguage.Zh,
      theme: themeManager.getCurrentTheme(),
      maxHistory: parseInt(localStorage.getItem('maxHistory') || '500'),
      shortcutOpen: localStorage.getItem('shortcutOpen') || 'Alt+1',
      shortcutInput: localStorage.getItem('shortcutInput') || 'Alt+1~9',
      shortcutSettings: localStorage.getItem('shortcutSettings') || 'Alt+`',
      shortcutOpenModifiers: 1,
      shortcutOpenKey: '1',
      shortcutSettingsModifiers: 1,
      shortcutSettingsKey: '`',
      autoStart: localStorage.getItem('autoStart') !== 'false',
      ignoredApps: JSON.parse(localStorage.getItem('ignoredApps') || '[]'),
    };
  }

  private saveSettings(): void {
    localStorage.setItem('language', this.settings.language);
    localStorage.setItem('theme', this.settings.theme);
    localStorage.setItem('maxHistory', String(this.settings.maxHistory));
    localStorage.setItem('shortcutOpen', this.settings.shortcutOpen);
    localStorage.setItem('shortcutInput', this.settings.shortcutInput);
    localStorage.setItem('shortcutSettings', this.settings.shortcutSettings);
    localStorage.setItem('autoStart', String(this.settings.autoStart));
    localStorage.setItem('ignoredApps', JSON.stringify(this.settings.ignoredApps));
  }

  private render(): void {
    this.container.innerHTML = `
      <div class="settings-window">
        <div class="settings-sidebar"></div>
        <div class="settings-content"></div>
      </div>
    `;

    this.renderSidebar();
    this.renderContent();
  }

  private renderSidebar(): void {
    const sidebar = this.container.querySelector('.settings-sidebar')!;

    sidebar.innerHTML = `
      <div class="sidebar-nav">
        <button class="sidebar-item ${this.selectedModule === SettingsModule.Shortcuts ? 'active' : ''}" data-module="${SettingsModule.Shortcuts}">
          <span class="sidebar-icon">⌨️</span>
          ${localization.tr('settings.module_shortcuts')}
        </button>
        <button class="sidebar-item ${this.selectedModule === SettingsModule.Other ? 'active' : ''}" data-module="${SettingsModule.Other}">
          <span class="sidebar-icon">⚙️</span>
          ${localization.tr('settings.module_other')}
        </button>
      </div>
    `;
  }

  private renderContent(): void {
    const content = this.container.querySelector('.settings-content')!;

    switch (this.selectedModule) {
      case SettingsModule.Shortcuts:
        content.innerHTML = this.renderShortcutsModule();
        break;
      case SettingsModule.Other:
        content.innerHTML = this.renderOtherModule();
        break;
    }
  }

  private renderShortcutsModule(): string {
    return `
      <div class="settings-card">
        <div class="setting-row">
          <div class="setting-label">
            <div class="setting-title">${localization.tr('shortcuts.open_window')}</div>
          </div>
          <div class="shortcut-input-group">
            ${this.renderKeycap(this.settings.shortcutOpen, 'open')}
            ${this.settings.shortcutOpen ? '<button style="background:none;border:none;color:var(--text-secondary);cursor:pointer;font-size:15px;">✕</button>' : ''}
          </div>
        </div>
        <div class="divider"></div>
        
        <div class="setting-row">
          <div class="setting-label">
            <div class="setting-title">${localization.tr('shortcuts.select_paste')}</div>
          </div>
          <div class="shortcut-input-group">
            <select class="picker-select" id="modifier-select" style="width:90px;height:38px;">
              <option value="alt" ${this.settings.shortcutOpen === 'Alt+' ? 'selected' : ''}>Alt</option>
              <option value="ctrl" ${this.settings.shortcutOpen === 'Ctrl+' ? 'selected' : ''}>Ctrl</option>
              <option value="shift" ${this.settings.shortcutOpen === 'Shift+' ? 'selected' : ''}>Shift</option>
            </select>
            <div class="keycap" style="width:90px;cursor:default;">1~9</div>
          </div>
        </div>
        <div class="divider"></div>

        <div class="setting-row">
          <div class="setting-label">
            <div class="setting-title">${localization.tr('shortcuts.open_settings')}</div>
          </div>
          <div class="shortcut-input-group">
            ${this.renderKeycap(this.settings.shortcutSettings, 'settings')}
            ${this.settings.shortcutSettings ? '<button style="background:none;border:none;color:var(--text-secondary);cursor:pointer;font-size:15px;">✕</button>' : ''}
          </div>
        </div>
      </div>
    `;
  }

  private renderOtherModule(): string {
    return `
      <div class="settings-card">
        <div class="setting-row">
          <div class="setting-label">
            <div class="setting-title">${localization.tr('other.auto_start')}</div>
            <div class="setting-desc">${localization.tr('other.auto_start_desc')}</div>
          </div>
          <input type="checkbox" class="toggle-switch" id="auto-start-toggle" 
                 ${this.settings.autoStart ? 'checked' : ''}>
        </div>
        <div class="divider"></div>

        <div class="setting-row">
          <div class="setting-label">
            <div class="setting-title">${localization.tr('other.theme')}</div>
          </div>
          <select class="picker-select" id="theme-select">
            <option value="light" ${this.settings.theme === AppTheme.Light ? 'selected' : ''}>${localization.tr('theme.light')}</option>
            <option value="dark" ${this.settings.theme === AppTheme.Dark ? 'selected' : ''}>${localization.tr('theme.dark')}</option>
            <option value="warm" ${this.settings.theme === AppTheme.Warm ? 'selected' : ''}>${localization.tr('theme.warm')}</option>
            <option value="auto" ${this.settings.theme === AppTheme.Auto ? 'selected' : ''}>${localization.tr('theme.auto')}</option>
          </select>
        </div>
        <div class="divider"></div>

        <div class="setting-row">
          <div class="setting-label">
            <div class="setting-title">${localization.tr('other.language')}</div>
          </div>
          <select class="picker-select" id="language-select">
            <option value="zh" ${this.settings.language === AppLanguage.Zh ? 'selected' : ''}>${localization.tr('language.zh')}</option>
            <option value="en" ${this.settings.language === AppLanguage.En ? 'selected' : ''}>${localization.tr('language.en')}</option>
          </select>
        </div>
        <div class="divider"></div>

        <div class="setting-row">
          <div class="setting-label">
            <div class="setting-title">${localization.tr('other.accessibility')}</div>
            <div class="setting-desc">${localization.tr('other.accessibility_desc')}</div>
          </div>
          <div class="permission-status">
            <span class="permission-dot granted"></span>
            <span>${localization.tr('other.accessibility_granted')}</span>
            <button class="permission-btn primary">${localization.tr('other.check')}</button>
          </div>
        </div>
        <div class="divider"></div>

        <div style="padding-top:8px;">
          <div class="setting-title" style="margin-bottom:10px;">${localization.tr('other.ignored_apps')}</div>
          <div class="setting-desc" style="margin-bottom:12px;">${localization.tr('other.ignored_apps_desc')}</div>
          
          <div id="ignored-apps-list">
            ${this.settings.ignoredApps.map(app => `
              <div style="display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:0.5px solid var(--list-row-divider);">
                <span style="font-size:11px;">📱</span>
                <span style="flex:1;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${app}</span>
                <button class="app-chip-remove" data-app="${app}">✕</button>
              </div>
            `).join('')}
          </div>
          
          <button id="add-ignored-app" style="
            display:flex;align-items:center;gap:6px;
            padding:9px;width:100%;
            background:none;border:1px dashed var(--separator);
            color:var(--text-secondary);cursor:pointer;
            font-size:13px;margin-top:4px;border-radius:6px;
          ">
            <span>+</span> ${localization.tr('other.add_app')}
          </button>
        </div>
      </div>
    `;
  }

  private renderKeycap(value: string, field: string): string {
    if (this.recordingField === field) {
      return `<div class="keycap recording" data-field="${field}">${localization.tr('shortcuts.recording')}</div>`;
    }

    if (!value) {
      return `<div class="keycap placeholder" data-field="${field}">${localization.tr('shortcuts.click_to_set')}</div>`;
    }

    return `<div class="keycap" data-field="${field}">${value}</div>`;
  }

  private setupEventListeners(): void {
    // Sidebar navigation
    this.container.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;

      if (target.closest('.sidebar-item')) {
        const module = (target.closest('.sidebar-item') as HTMLElement).dataset.module as SettingsModule;
        if (module) {
          this.selectedModule = module;
          this.renderSidebar();
          this.renderContent();
        }
        return;
      }

      // Keycap recording
      if (target.closest('.keycap')) {
        const keycap = target.closest('.keycap') as HTMLElement;
        const field = keycap.dataset.field;
        if (field) {
          this.startRecording(field);
        }
        return;
      }

      // Clear shortcut button
      if (target.closest('.shortcut-input-group > button:last-child')) {
        const row = target.closest('.setting-row');
        if (row) {
          const isSettingsRow = row.textContent?.includes(localization.tr('shortcuts.open_settings'));
          if (isSettingsRow) {
            this.settings.shortcutSettings = '';
          } else {
            this.settings.shortcutOpen = '';
          }
          this.saveSettings();
          this.renderContent();
        }
        return;
      }

      // Auto start toggle
      if (target.closest('#auto-start-toggle')) {
        const toggle = target.closest('#auto-start-toggle') as HTMLInputElement;
        this.settings.autoStart = toggle.checked;
        this.saveSettings();
        return;
      }

      // Theme select
      if (target.closest('#theme-select')) {
        const select = target as HTMLSelectElement;
        this.settings.theme = select.value as AppTheme;
        themeManager.applyTheme(this.settings.theme);
        this.saveSettings();
        return;
      }

      // Language select
      if (target.closest('#language-select')) {
        const select = target as HTMLSelectElement;
        this.settings.language = select.value as AppLanguage;
        localization.switchLanguage(this.settings.language);
        this.saveSettings();
        this.render();
        return;
      }

      // Remove ignored app
      if (target.closest('.app-chip-remove')) {
        const btn = target.closest('.app-chip-remove') as HTMLElement;
        const app = btn.dataset.app;
        if (app) {
          this.settings.ignoredApps = this.settings.ignoredApps.filter(a => a !== app);
          this.saveSettings();
          this.renderContent();
        }
        return;
      }

      // Add ignored app
      if (target.closest('#add-ignored-app')) {
        this.addIgnoredApp();
        return;
      }
    });

    // Keyboard recording
    document.addEventListener('keydown', (e) => {
      if (this.recordingField) {
        e.preventDefault();
        e.stopPropagation();

        const modifiers = [];
        if (e.altKey) modifiers.push('Alt');
        if (e.ctrlKey) modifiers.push('Ctrl');
        if (e.shiftKey) modifiers.push('Shift');
        if (e.metaKey) modifiers.push('Cmd');

        let key = e.key.toUpperCase();
        if (key === ' ') key = 'Space';
        if (key.length > 1 && !['ALT', 'CONTROL', 'SHIFT', 'META'].includes(key)) {
          key = key.charAt(0);
        }

        const shortcut = [...modifiers, key].join('+');

        if (this.recordingField === 'open') {
          this.settings.shortcutOpen = shortcut;
        } else if (this.recordingField === 'settings') {
          this.settings.shortcutSettings = shortcut;
        }

        this.recordingField = null;
        this.saveSettings();
        this.renderContent();
      }
    });
  }

  private startRecording(field: string): void {
    this.recordingField = field;
    this.renderContent();

    // Focus on the window to capture keyboard events
    setTimeout(() => {
      window.focus();
    }, 100);
  }

  private async addIgnoredApp(): Promise<void> {
    const appName = prompt(localization.tr('panel.select_app'));
    if (appName && !this.settings.ignoredApps.includes(appName)) {
      this.settings.ignoredApps.push(appName);
      this.saveSettings();
      this.renderContent();
    }
  }

  destroy(): void {}
}