import { invoke } from '@tauri-apps/api/core';
import { ClipboardRecord, ContentType } from '../models/ClipboardRecord';

class DatabaseManager {
  async getRecords(limit: number = 60, filter?: ContentType): Promise<ClipboardRecord[]> {
    return invoke<ClipboardRecord[]>('get_records', { limit, filter });
  }

  async getRecordById(id: string): Promise<ClipboardRecord | null> {
    return invoke<ClipboardRecord | null>('get_record_by_id', { id });
  }

  async getFavorites(limit: number = 50): Promise<ClipboardRecord[]> {
    return invoke<ClipboardRecord[]>('get_favorites', { limit });
  }

  async addToFavorites(record: ClipboardRecord): Promise<void> {
    return invoke('add_to_favorites', { record });
  }

  async removeFromFavorites(id: string): Promise<void> {
    return invoke('remove_from_favorites', { id });
  }

  async isInFavorites(id: string): Promise<boolean> {
    return invoke<boolean>('is_in_favorites', { id });
  }

  async deleteRecord(id: string): Promise<void> {
    return invoke('delete_record', { id });
  }
}

export const databaseManager = new DatabaseManager();