import { get, set, del } from 'idb-keyval';

export async function readPersisted<T>(key: string, fallback: T): Promise<T> {
  try {
    const idbVal = await get<T>(key);
    if (idbVal !== undefined) return idbVal;
  } catch {
    // Fallback to localStorage if IndexedDB is restricted
  }
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // Ignore storage read errors
  }
  return fallback;
}

export async function writePersisted<T>(key: string, value: T): Promise<void> {
  try {
    await set(key, value);
  } catch {
    // Fallback to localStorage
  }
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export async function clearPersisted(key: string): Promise<void> {
  try {
    await del(key);
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}
