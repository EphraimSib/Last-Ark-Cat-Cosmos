import { openDB } from 'idb';
import { SaveDataV1 } from '../types';

const DB_NAME = 'last-ark-cat-cosmos';
const STORE_NAME = 'saves';
const SAVE_KEY = 'primary-save-v1';
const LOCAL_STORAGE_KEY = 'last_ark_save_v1';
const MUTE_KEY = 'last_ark_muted';

async function getDb() {
  if (typeof indexedDB === 'undefined') return null;
  try {
    return await openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  } catch {
    return null;
  }
}

export async function saveGameData(data: SaveDataV1): Promise<boolean> {
  try {
    const db = await getDb();
    if (db) {
      await db.put(STORE_NAME, data, SAVE_KEY);
    }
  } catch {
    // Fallback to localStorage below
  }
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    localStorage.setItem(MUTE_KEY, data.muted ? '1' : '0');
    return true;
  } catch {
    return false;
  }
}

export async function loadGameData(): Promise<SaveDataV1 | null> {
  try {
    const db = await getDb();
    if (db) {
      const record = (await db.get(STORE_NAME, SAVE_KEY)) as SaveDataV1 | undefined;
      if (record && record.saveVersion === 1 && Array.isArray(record.rooms)) {
        return record;
      }
    }
  } catch (err) {
    console.warn('IndexedDB load failed, falling back to localStorage:', err);
  }

  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveDataV1;
    if (parsed && parsed.saveVersion === 1 && Array.isArray(parsed.rooms)) {
      return parsed;
    }
    console.warn('Save data version mismatch or incomplete; starting fresh.');
    return null;
  } catch (err) {
    console.warn('Corrupted save ignored; starting fresh:', err);
    return null;
  }
}

export async function clearGameData(): Promise<void> {
  try {
    const db = await getDb();
    if (db) {
      await db.delete(STORE_NAME, SAVE_KEY);
    }
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function loadMutePreference(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMutePreference(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore
  }
}
