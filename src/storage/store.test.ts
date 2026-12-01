import { beforeEach, expect, test } from 'vitest';
import { LEGACY_KEY, STORAGE_KEY, loadData, saveData } from './store';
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

const SEED = ['Mainfloor 1', 'Mainfloor 2', 'Mainfloor 3', 'Mainfloor 4', 'Mainfloor 5', 'Boiler 1', 'Boiler 2', 'Boiler 3', 'Boiler 4'];
const keysOf = (s: MemoryStorage) => [...Array(s.length).keys()].map((i) => s.key(i)!);

test('uses the v2 key and the v1 legacy key', () => {
  expect(STORAGE_KEY).toBe('trinkgeld:v2');
  expect(LEGACY_KEY).toBe('trinkgeld:v1');
});

test('round-trips saved data', () => {
  const data = addPerson(emptyData(), 'Anna');
  saveData(data, storage);
  expect(loadData(storage)).toEqual(data);
});

test('returns empty data with seeded positions when nothing is stored', () => {
  const d = loadData(storage);
  expect(d.version).toBe(2);
  expect(d.team).toEqual([]);
  expect(d.shifts).toEqual([]);
  expect(d.positions.map((p) => p.name)).toEqual(SEED);
});

test('starts from v1: keeps team, drops shifts, removes legacy key, saves v2', () => {
  storage.setItem(LEGACY_KEY, JSON.stringify({
    version: 1,
    team: [{ id: 'a', name: 'Anna' }],
    shifts: [{ id: 's1', date: '2026-01-01', totalCents: 100, entries: [] }],
  }));
  const d = loadData(storage);
  expect(d.version).toBe(2);
  expect(d.team).toEqual([{ id: 'a', name: 'Anna' }]);
  expect(d.shifts).toEqual([]);
  expect(d.positions.map((p) => p.name)).toEqual(SEED);
  expect(storage.getItem(LEGACY_KEY)).toBeNull();
  expect(JSON.parse(storage.getItem(STORAGE_KEY)!)).toEqual(d);
});

test('v2 wins over a leftover v1', () => {
  const data = addPerson(emptyData(), 'Bea');
  saveData(data, storage);
  storage.setItem(LEGACY_KEY, JSON.stringify({ version: 1, team: [{ id: 'a', name: 'Anna' }], shifts: [] }));
  expect(loadData(storage)).toEqual(data);
});

test.each(['{not json', JSON.stringify({ version: 1, team: [], shifts: [] }), JSON.stringify({ foo: 1 })])(
  'backs up unreadable v2 data %j instead of losing it',
  (raw) => {
    storage.setItem(STORAGE_KEY, raw);
    const d = loadData(storage);
    expect(d.version).toBe(2);
    expect(d.team).toEqual([]);
    expect(d.positions.map((p) => p.name)).toEqual(SEED);
    const backupKey = keysOf(storage).find((k) => k.startsWith('trinkgeld:v2:corrupt-'));
    expect(backupKey).toBeDefined();
    expect(storage.getItem(backupKey!)).toBe(raw);
  },
);

test('ignores and removes corrupt v1 data', () => {
  storage.setItem(LEGACY_KEY, '{not json');
  const d = loadData(storage);
  expect(d.team).toEqual([]);
  expect(d.positions.map((p) => p.name)).toEqual(SEED);
  expect(storage.getItem(LEGACY_KEY)).toBeNull();
});

const V1_RAW = JSON.stringify({
  version: 1,
  team: [{ id: 'a', name: 'Anna' }],
  shifts: [{ id: 's1', date: '2026-01-01', totalCents: 100, entries: [] }],
});

test('v1 upgrade: failing v2 save keeps v1 untouched and does not throw', () => {
  storage.setItem(LEGACY_KEY, V1_RAW);
  const real = storage.setItem.bind(storage);
  storage.setItem = (k: string, v: string) => {
    if (k === STORAGE_KEY) throw new Error('QuotaExceededError');
    real(k, v);
  };
  let d!: ReturnType<typeof loadData>;
  expect(() => { d = loadData(storage); }).not.toThrow();
  expect(d.team).toEqual([{ id: 'a', name: 'Anna' }]);
  expect(storage.getItem(LEGACY_KEY)).toBe(V1_RAW);
  expect(storage.getItem('trinkgeld:v1:backup')).toBeNull();
});

test('v1 upgrade: success keeps the raw v1 string in a backup key and removes v1', () => {
  storage.setItem(LEGACY_KEY, V1_RAW);
  loadData(storage);
  expect(storage.getItem('trinkgeld:v1:backup')).toBe(V1_RAW);
  expect(storage.getItem(LEGACY_KEY)).toBeNull();
  expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
});

test('v1 upgrade: malformed team entries are filtered out', () => {
  storage.setItem(LEGACY_KEY, JSON.stringify({
    version: 1,
    team: [{ id: 'a', name: 'Anna' }, { id: 5, name: 'Bad' }, { name: 'NoId' }, null, 'x'],
    shifts: [],
  }));
  expect(loadData(storage).team).toEqual([{ id: 'a', name: 'Anna' }]);
});

test('v1 key with wrong-shape JSON yields empty team, seeded positions, no throw', () => {
  storage.setItem(LEGACY_KEY, JSON.stringify({ version: 1 }));
  let d!: ReturnType<typeof loadData>;
  expect(() => { d = loadData(storage); }).not.toThrow();
  expect(d.team).toEqual([]);
  expect(d.positions.map((p) => p.name)).toEqual(SEED);
});
