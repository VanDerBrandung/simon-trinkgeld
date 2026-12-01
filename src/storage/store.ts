import { emptyData } from '../domain/actions';
import type { AppData } from '../domain/types';

export const STORAGE_KEY = 'trinkgeld:v1';

function isAppData(value: unknown): value is AppData {
  const v = value as AppData;
  return !!v && v.version === 1 && Array.isArray(v.team) && Array.isArray(v.shifts);
}

/** Loads stored data. Unreadable data is copied to a backup key instead of being silently discarded. */
export function loadData(storage: Storage = localStorage): AppData {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) return emptyData();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isAppData(parsed)) return parsed;
  } catch {
    // fall through to backup
  }
  storage.setItem(`${STORAGE_KEY}:corrupt-${Date.now()}`, raw);
  return emptyData();
}

export function saveData(data: AppData, storage: Storage = localStorage): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}
