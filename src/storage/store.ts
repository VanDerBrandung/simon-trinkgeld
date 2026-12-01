import { emptyData } from '../domain/actions';
import type { AppData, Person } from '../domain/types';

export const STORAGE_KEY = 'trinkgeld:v2';
export const LEGACY_KEY = 'trinkgeld:v1';

function isAppData(value: unknown): value is AppData {
  const v = value as AppData;
  return (
    !!v &&
    v.version === 2 &&
    Array.isArray(v.team) &&
    Array.isArray(v.positions) &&
    Array.isArray(v.shifts)
  );
}

/** Reads the v1 team (old shifts are intentionally dropped). Returns null if unreadable. */
function readLegacyTeam(raw: string): Person[] | null {
  try {
    const v = JSON.parse(raw) as { version?: unknown; team?: unknown };
    if (v && v.version === 1 && Array.isArray(v.team)) return v.team as Person[];
  } catch {
    // unreadable legacy data is ignored
  }
  return null;
}

/** Loads stored data. Unreadable v2 data is copied to a backup key instead of being silently discarded. */
export function loadData(storage: Storage = localStorage): AppData {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isAppData(parsed)) return parsed;
    } catch {
      // fall through to backup
    }
    storage.setItem(`${STORAGE_KEY}:corrupt-${Date.now()}`, raw);
    return emptyData();
  }

  const legacy = storage.getItem(LEGACY_KEY);
  if (legacy === null) return emptyData();
  const team = readLegacyTeam(legacy);
  storage.removeItem(LEGACY_KEY);
  if (!team) return emptyData();
  const data: AppData = { ...emptyData(), team };
  saveData(data, storage);
  return data;
}

export function saveData(data: AppData, storage: Storage = localStorage): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}
