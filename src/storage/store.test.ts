import { beforeEach, expect, test } from 'vitest';
import { STORAGE_KEY, loadData, saveData } from './store';
import { addPerson, emptyData } from '../domain/actions';

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(k: string) { return this.map.has(k) ? this.map.get(k)! : null; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  removeItem(k: string) { this.map.delete(k); }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
}

let storage: MemoryStorage;
beforeEach(() => { storage = new MemoryStorage(); });

test('uses the trinkgeld:v1 key', () => {
  expect(STORAGE_KEY).toBe('trinkgeld:v1');
});

test('round-trips saved data', () => {
  const data = addPerson(emptyData(), 'Anna');
  saveData(data, storage);
  expect(loadData(storage)).toEqual(data);
});

test('returns empty data when nothing is stored', () => {
  expect(loadData(storage)).toEqual(emptyData());
});

test.each(['{not json', JSON.stringify({ version: 2, team: [], shifts: [] }), JSON.stringify({ foo: 1 })])(
  'backs up unreadable data %j instead of losing it',
  (raw) => {
    storage.setItem(STORAGE_KEY, raw);
    expect(loadData(storage)).toEqual(emptyData());
    const backupKey = [...Array(storage.length).keys()].map((i) => storage.key(i)!).find((k) => k.startsWith('trinkgeld:v1:corrupt-'));
    expect(backupKey).toBeDefined();
    expect(storage.getItem(backupKey!)).toBe(raw);
  },
);
