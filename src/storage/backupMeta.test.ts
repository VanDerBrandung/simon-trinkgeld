import { expect, test } from 'vitest';
import { LAST_BACKUP_KEY, getLastBackup, setLastBackup } from './backupMeta';

class MemoryStorage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(k: string) { return this.map.get(k) ?? null; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  removeItem(k: string) { this.map.delete(k); }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
}

test('uses its own key outside the app data', () => {
  expect(LAST_BACKUP_KEY).toBe('trinkgeld:lastBackupAt');
});

test('returns null before the first backup and the stored timestamp afterwards', () => {
  const s = new MemoryStorage() as unknown as Storage;
  expect(getLastBackup(s)).toBeNull();
  setLastBackup('2026-12-01T20:00:00.000Z', s);
  expect(getLastBackup(s)).toBe('2026-12-01T20:00:00.000Z');
});

test('a failing storage does not throw', () => {
  const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('quota'); } } as unknown as Storage;
  expect(getLastBackup(broken)).toBeNull();
  expect(() => setLastBackup('2026-12-01T20:00:00.000Z', broken)).not.toThrow();
});
