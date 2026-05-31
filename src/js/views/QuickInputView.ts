import { ClipboardRecord, RecordFilter, ContentType } from '../models/ClipboardRecord';
import { databaseManager } from '../services/DatabaseManager';
import { localization } from '../services/Localization';

export class QuickInputView {
  private container: HTMLElement;
  private records: ClipboardRecord[] = [];
  private selectedFilter: RecordFilter = RecordFilter.All;
  private previewRecord: ClipboardRecord | null = null;
  private hoveredId: string | null = null;
  private lastTapId: string | null = null;
  private lastTapTime: number = 0;
  private tapTimer: number | null = null;
  private imageCache: Map<string, HTMLImageElement> = new Map();
  
  public onSelect?: (record: ClipboardRecord) => void;
  public onClose?: () => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.render();
    this.loadRecords();
    this.setupEventListeners();
  }

  private render(): void {
    this.container.innerHTML = `
      <div class="quick-input-window">
        <div class="filter-bar"></div>
        <div class="records-list"></div>
        <div class="preview-panel">
          <div class="preview-action-bar"></div>
          <div class="preview-content"></div>
        </div>
      </div>
    `;

    this.renderFilterBar();
    this.renderRecords();
    this.renderPreviewPanel();
  }

  private renderFilterBar(): void {
    const filterBar = this.container.querySelector('.filter-bar')!;
    
    const filters = [
      { key: 'all', label: localization.tr('filter.all') },
      { key: 'text', label: localization.tr('filter.text') },
      { key: 'image', label: localization.tr('filter.image') },
      { key: 'file', label: localization.tr('filter.file') },
    ];

    let html = '';
    filters.forEach(f => {
      html += `<button class="filter-tag ${this.selectedFilter === f.key ? 'selected' : ''}" data-filter="${f.key}">${f.label}</button>`;
    });

    html += `
      <div class="favorite-tag">
        <span class="favorite-tag-indicator"></span>
        <button class="${this.selectedFilter === 'favorite' ? 'selected' : ''}" data-filter="favorite">${localization.tr('filter.favorite')}</button>
      </div>
      <div style="flex:1"></div>
      <button class="close-button" id="close-quick-input">✕</button>
    `;

    filterBar.innerHTML = html;
  }

  private async loadRecords(): Promise<void> {
    try {
      switch (this.selectedFilter) {
        case RecordFilter.All:
          this.records = await databaseManager.getRecords(60);
          break;
        case RecordFilter.Text:
          this.records = await databaseManager.getRecords(60, ContentType.Text);
          break;
        case RecordFilter.Image:
          this.records = await databaseManager.getRecords(60, ContentType.Image);
          break;
        case RecordFilter.File:
          this.records = await databaseManager.getRecords(60, ContentType.File);
          break;
        case RecordFilter.Favorite:
          this.records = await databaseManager.getFavorites(60);
          break;
      }

      if (this.previewRecord === null && this.records.length > 0) {
        this.previewRecord = this.records[0];
      }

      this.renderRecords();
      this.renderPreviewPanel();
    } catch (error) {
      console.error('[QuickInputView] Failed to load records:', error);
    }
  }

  private renderRecords(): void {
    const listContainer = this.container.querySelector('.records-list')!;
    
    if (this.records.length === 0) {
      listContainer.innerHTML = '<div style="padding:40px;text-align:center;color:var(--text-secondary);opacity:0.5;">暂无记录</div>';
      return;
    }

    let html = '';
    this.records.forEach((record, index) => {
      const isSelected = this.previewRecord?.id === record.id;
      const isHovered = this.hoveredId === record.id;

      html += `
        <div class="record-row ${isSelected ? 'selected' : ''} ${isHovered ? 'hovered' : ''}" 
             data-id="${record.id}" data-index="${index}">
          <span class="record-index">${index + 1}</span>
          ${record.type === 'image' && record.imagePath ? 
            `<img class="record-thumbnail" src="" alt="" data-image-path="${record.imagePath}">` : 
            ''}
          <div class="record-content">
            ${record.type === 'file' && record.filePaths ?
              record.filePaths.slice(0, 2).map(path => 
                `<div class="record-text">${path}</div>`
              ).join('') +
              (record.filePaths.length > 2 ? 
                `<div class="record-meta">${localization.tr('record.more_files', record.filePaths.length)}</div>` : ''
              ) :
              `<div class="record-text">${record.content || record.displayText}</div>` +
              (record.type === 'image' ? 
                `<div class="record-meta">${record.displayText}</div>` : 
                '')
            }
          </div>
          ${record.type === 'text' && record.content ?
            `<span class="record-badge">${localization.tr('record.chars', record.content.length)}</span>` :
            ''
          }
          <span class="record-badge">Alt+${index + 1}</span>
        </div>
        ${index < this.records.length - 1 ? '<div class="divider" style="margin-left:28px"></div>' : ''}
      `;
    });

    listContainer.innerHTML = html;
    this.loadImages();
  }

  private async loadImages(): Promise<void> {
    const thumbnails = this.container.querySelectorAll('.record-thumbnail[data-image-path]');
    
    for (const img of thumbnails) {
      const imagePath = (img as HTMLElement).dataset.imagePath!;
      
      if (this.imageCache.has(imagePath)) {
        (img as HTMLImageElement).src = this.imageCache.get(imagePath)!.src;
        continue;
      }

      try {
        const imageUrl = await invoke<string>('get_image_url', { path: imagePath });
        const image = new Image();
        image.src = imageUrl;
        image.onload = () => {
          this.imageCache.set(imagePath, image);
          (img as HTMLImageElement).src = imageUrl;
        };
      } catch (error) {
        console.error('[QuickInputView] Failed to load image:', error);
      }
    }
  }

  private renderPreviewPanel(): void {
    const actionBar = this.container.querySelector('.preview-action-bar')!;
    const contentArea = this.container.querySelector('.preview-content')!;

    if (!this.previewRecord) {
      contentArea.innerHTML = `<div class="preview-empty">${localization.tr('record.no_preview')}</div>`;
      actionBar.innerHTML = '';
      return;
    }

    const record = this.previewRecord;
    
    // Action bar
    let actionHtml = '';
    
    if (record.type !== 'file') {
      actionHtml += `<button class="action-button" id="toggle-favorite">${localization.tr('preview.add_favorite')}</button>`;
    }

    if (record.type === 'file' && record.filePaths) {
      actionHtml += `<button class="action-button" id="copy-filename">${localization.tr('preview.copy_filename')}</button>`;
      actionHtml += `<button class="action-button" id="copy-path">${localization.tr('preview.copy_path')}</button>`;
    }

    if (record.type === 'text' && record.content) {
      actionHtml += `<button class="action-button" id="trim-whitespace">${localization.tr('preview.trim_whitespace')}</button>`;
    }

    actionBar.innerHTML = actionHtml;

    // Content area
    if (record.type === 'image' && record.imagePath) {
      contentArea.innerHTML = `<img class="preview-image" src="" alt="">`;
      this.loadPreviewImage(record.imagePath);
    } else if (record.type === 'file' && record.filePaths) {
      contentArea.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${record.filePaths.slice(0, 10).map(path => `
            <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-primary);">
              📄 <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${path}</span>
            </div>
          `).join('')}
          ${record.filePaths.length > 10 ? 
            `<div style="font-size:11px;color:var(--text-secondary);padding-top:4px;">
              ${localization.tr('record.more_files', record.filePaths.length)}
            </div>` : ''
          }
        </div>
      `;
    } else {
      contentArea.innerHTML = `<pre class="preview-text">${this.escapeHtml(record.content || '')}</pre>`;
    }

    this.updateFavoriteButton();
  }

  private async loadPreviewImage(imagePath: string): Promise<void> {
    const img = this.container.querySelector('.preview-image') as HTMLImageElement;
    if (!img) return;

    try {
      const imageUrl = await invoke<string>('get_image_url', { path: imagePath });
      img.src = imageUrl;
    } catch (error) {
      console.error('[QuickInputView] Failed to load preview image:', error);
    }
  }

  private async updateFavoriteButton(): Promise<void> {
    const btn = this.container.querySelector('#toggle-favorite') as HTMLButtonElement;
    if (!btn || !this.previewRecord) return;

    try {
      const isFav = await databaseManager.isInFavorites(this.previewRecord.id);
      btn.textContent = isFav ? localization.tr('preview.remove_favorite') : localization.tr('preview.add_favorite');
      btn.className = `action-button ${isFav ? 'danger' : ''}`;
    } catch (error) {
      console.error('[QuickInputView] Failed to check favorite status:', error);
    }
  }

  private setupEventListeners(): void {
    // Filter clicks
    this.container.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      
      // Close button
      if (target.closest('#close-quick-input')) {
        this.onClose?.();
        return;
      }

      // Filter tags
      if (target.closest('.filter-tag') || target.closest('.favorite-tag button')) {
        const filterEl = target.closest('[data-filter]') as HTMLElement;
        if (filterEl) {
          this.selectedFilter = filterEl.dataset.filter as RecordFilter;
          this.renderFilterBar();
          this.loadRecords();
        }
        return;
      }

      // Record row click
      const recordRow = target.closest('.record-row');
      if (recordRow) {
        const id = (recordRow as HTMLElement).dataset.id!;
        const index = parseInt((recordRow as HTMLElement).dataset.index!);
        const record = this.records[index];

        if (!record) return;

        this.handleRecordClick(record);
        return;
      }

      // Action buttons
      if (target.closest('#toggle-favorite')) {
        this.handleToggleFavorite();
        return;
      }

      if (target.closest('#copy-filename')) {
        this.handleCopyFilename();
        return;
      }

      if (target.closest('#copy-path')) {
        this.handleCopyPath();
        return;
      }

      if (target.closest('#trim-whitespace')) {
        this.handleTrimWhitespace();
        return;
      }
    });

    // Hover effects
    this.container.addEventListener('mouseover', (e) => {
      const recordRow = (e.target as HTMLElement).closest('.record-row');
      if (recordRow) {
        this.hoveredId = (recordRow as HTMLElement).dataset.id!;
        this.updateRecordStyles();
      }
    });

    this.container.addEventListener('mouseout', (e) => {
      const recordRow = (e.target as HTMLElement).closest('.record-row');
      if (recordRow) {
        this.hoveredId = null;
        this.updateRecordStyles();
      }
    });

    // ESC key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.onClose?.();
      } else if (e.altKey && e.key >= '1' && e.key <= '9') {
        const index = parseInt(e.key) - 1;
        if (index < this.records.length) {
          this.onSelect?.(this.records[index]);
        }
      }
    });
  }

  private handleRecordClick(record: ClipboardRecord): void {
    const now = Date.now();
    const isDoubleTap = record.id === this.lastTapId && (now - this.lastTapTime) < 300;

    if (isDoubleTap) {
      if (this.tapTimer) {
        clearTimeout(this.tapTimer);
        this.tapTimer = null;
      }
      this.onSelect?.(record);
      this.lastTapId = null;
    } else {
      this.previewRecord = record;
      this.lastTapId = record.id;
      this.lastTapTime = now;
      
      if (this.tapTimer) {
        clearTimeout(this.tapTimer);
      }
      
      this.tapTimer = window.setTimeout(() => {
        this.lastTapId = null;
      }, 300);

      this.renderRecords();
      this.renderPreviewPanel();
    }
  }

  private updateRecordStyles(): void {
    this.container.querySelectorAll('.record-row').forEach(row => {
      const id = (row as HTMLElement).dataset.id!;
      row.classList.toggle('selected', this.previewRecord?.id === id);
      row.classList.toggle('hovered', this.hoveredId === id);
    });
  }

  private async handleToggleFavorite(): Promise<void> {
    if (!this.previewRecord) return;

    try {
      const isFav = await databaseManager.isInFavorites(this.previewRecord.id);
      
      if (isFav) {
        await databaseManager.removeFromFavorites(this.previewRecord.id);
      } else {
        await databaseManager.addToFavorites(this.previewRecord);
      }

      if (this.selectedFilter === RecordFilter.Favorite) {
        await this.loadRecords();
      }

      this.updateFavoriteButton();
    } catch (error) {
      console.error('[QuickInputView] Failed to toggle favorite:', error);
    }
  }

  private async handleCopyFilename(): Promise<void> {
    if (!this.previewRecord?.filePaths) return;

    const filenames = this.previewRecord.filePaths
      .map(path => path.split(/[\\/]/).pop() || path)
      .join('\n');
    
    await navigator.clipboard.writeText(filenames);
  }

  private async handleCopyPath(): Promise<void> {
    if (!this.previewRecord?.filePaths) return;

    const paths = this.previewRecord.filePaths.join('\n');
    await navigator.clipboard.writeText(paths);
  }

  private async handleTrimWhitespace(): Promise<void> {
    if (!this.previewRecord?.content) return;

    const trimmed = this.previewRecord.content.trim();
    await navigator.clipboard.writeText(trimmed);
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  destroy(): void {
    if (this.tapTimer) {
      clearTimeout(this.tapTimer);
    }
  }
}

// Import invoke for image loading
declare function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T>;