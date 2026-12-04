/**
 * Safe local storage and IndexedDB storage utility for Azkari
 * Handles large audio files (MP3/Audio uploads) seamlessly without hitting LocalStorage quotas.
 */

import { AppSettings, PostPrayerDuaAudioFile } from '../types';

const DB_NAME = 'azkari_indexed_db';
const DB_VERSION = 1;
const STORE_NAME = 'audio_files';

let dbPromise: Promise<IDBDatabase> | null = null;

function getDB(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.reject(new Error('IndexedDB is not supported in this environment'));
  }

  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };

        request.onsuccess = (event) => {
          resolve((event.target as IDBOpenDBRequest).result);
        };

        request.onerror = (event) => {
          console.warn('IndexedDB open error:', (event.target as IDBOpenDBRequest).error);
          reject((event.target as IDBOpenDBRequest).error);
        };
      } catch (e) {
        reject(e);
      }
    });
  }

  return dbPromise;
}

/**
 * Save large audio string (Data URL or Blob URL) to IndexedDB
 */
export async function saveAudioToDB(key: string, dataUrl: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(dataUrl, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`Failed to save audio [${key}] to IndexedDB:`, err);
  }
}

/**
 * Retrieve audio string from IndexedDB by key
 */
export async function getAudioFromDB(key: string): Promise<string | null> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(req.result || null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`Failed to get audio [${key}] from IndexedDB:`, err);
    return null;
  }
}

/**
 * Delete audio from IndexedDB
 */
export async function deleteAudioFromDB(key: string): Promise<void> {
  try {
    const db = await getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`Failed to delete audio [${key}] from IndexedDB:`, err);
  }
}

/**
 * Safe LocalStorage set with quota protection
 */
export function safeLocalStorageSet(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;

  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err: any) {
    console.warn(`LocalStorage setItem failed for key [${key}]. Quota may be exceeded:`, err);

    // Try to recover by clearing non-critical cached data
    try {
      // Find old keys to clean
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('azkari_tasbih_daily_') || k.startsWith('cache_'))) {
          localStorage.removeItem(k);
        }
      }
      // Retry once
      localStorage.setItem(key, value);
      return true;
    } catch (retryErr) {
      console.error(`LocalStorage critical quota failure for [${key}]:`, retryErr);
      return false;
    }
  }
}

/**
 * Safe LocalStorage get with fallback
 */
export function safeLocalStorageGet(key: string, fallback: string | null = null): string | null {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch (err) {
    console.warn(`LocalStorage getItem error for key [${key}]:`, err);
    return fallback;
  }
}

/**
 * Sanitizes settings before saving to LocalStorage.
 * Large data URLs (uploaded MP3 files) are moved to IndexedDB to keep LocalStorage small.
 */
export async function saveSettingsSafely(settings: AppSettings): Promise<void> {
  const sanitizedSettings: AppSettings = { ...settings };

  // 1. Handle Custom Athan Audio
  if (
    sanitizedSettings.customAthanAudioUrl &&
    (sanitizedSettings.customAthanAudioUrl.startsWith('data:') ||
      sanitizedSettings.customAthanAudioUrl.length > 500)
  ) {
    const dbKey = 'athan_custom';
    await saveAudioToDB(dbKey, sanitizedSettings.customAthanAudioUrl);
    sanitizedSettings.customAthanAudioUrl = `indexeddb:${dbKey}`;
  }

  // 2. Handle Custom Post-Prayer Dua Legacy Single URL
  if (
    sanitizedSettings.customPostPrayerDuaAudioUrl &&
    (sanitizedSettings.customPostPrayerDuaAudioUrl.startsWith('data:') ||
      sanitizedSettings.customPostPrayerDuaAudioUrl.length > 500)
  ) {
    const dbKey = 'dua_legacy';
    await saveAudioToDB(dbKey, sanitizedSettings.customPostPrayerDuaAudioUrl);
    sanitizedSettings.customPostPrayerDuaAudioUrl = `indexeddb:${dbKey}`;
  }

  // 3. Handle Multiple Post-Prayer Dua Files
  if (sanitizedSettings.postPrayerDuaFiles && sanitizedSettings.postPrayerDuaFiles.length > 0) {
    const sanitizedFiles: PostPrayerDuaAudioFile[] = [];

    for (const file of sanitizedSettings.postPrayerDuaFiles) {
      if (file.audioUrl && (file.audioUrl.startsWith('data:') || file.audioUrl.length > 500)) {
        const dbKey = `dua_${file.id}`;
        await saveAudioToDB(dbKey, file.audioUrl);
        sanitizedFiles.push({
          ...file,
          audioUrl: `indexeddb:${dbKey}`,
        });
      } else {
        sanitizedFiles.push(file);
      }
    }

    sanitizedSettings.postPrayerDuaFiles = sanitizedFiles;
  }

  // Save the lightweight sanitized settings to LocalStorage
  safeLocalStorageSet('azkari_settings', JSON.stringify(sanitizedSettings));
}

/**
 * Hydrates settings by restoring any `indexeddb:` audio references with actual audio data.
 */
export async function hydrateSettings(settings: AppSettings): Promise<AppSettings> {
  const hydrated: AppSettings = { ...settings };

  // 1. Hydrate Custom Athan Audio
  if (hydrated.customAthanAudioUrl && hydrated.customAthanAudioUrl.startsWith('indexeddb:')) {
    const key = hydrated.customAthanAudioUrl.replace('indexeddb:', '');
    const audioData = await getAudioFromDB(key);
    if (audioData) {
      hydrated.customAthanAudioUrl = audioData;
    } else {
      hydrated.customAthanAudioUrl = '/audio/athan.mp3';
    }
  }

  // 2. Hydrate Custom Post-Prayer Dua Legacy URL
  if (
    hydrated.customPostPrayerDuaAudioUrl &&
    hydrated.customPostPrayerDuaAudioUrl.startsWith('indexeddb:')
  ) {
    const key = hydrated.customPostPrayerDuaAudioUrl.replace('indexeddb:', '');
    const audioData = await getAudioFromDB(key);
    if (audioData) {
      hydrated.customPostPrayerDuaAudioUrl = audioData;
    } else {
      hydrated.customPostPrayerDuaAudioUrl = '/audio/post_prayer_dua.mp3';
    }
  }

  // 3. Hydrate Multiple Post-Prayer Dua Files
  if (hydrated.postPrayerDuaFiles && hydrated.postPrayerDuaFiles.length > 0) {
    const hydratedFiles: PostPrayerDuaAudioFile[] = [];

    for (const file of hydrated.postPrayerDuaFiles) {
      if (file.audioUrl && file.audioUrl.startsWith('indexeddb:')) {
        const key = file.audioUrl.replace('indexeddb:', '');
        const audioData = await getAudioFromDB(key);
        hydratedFiles.push({
          ...file,
          audioUrl: audioData || file.audioUrl,
        });
      } else {
        hydratedFiles.push(file);
      }
    }

    hydrated.postPrayerDuaFiles = hydratedFiles;
  }

  return hydrated;
}
