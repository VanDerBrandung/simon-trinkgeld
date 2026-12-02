import { describe, expect, test } from 'vitest';
import { backupDue, backupFileName, createBackup, daysSince, mergeBackup, parseBackup } from './backup';
import type { AppData, Shift } from './types';

const shift = (id: string, updatedAt: string, totalCents = 1000, personId = 'p1', name = 'Luis'): Shift => ({
  id, date: '2026-11-28', defaultStart: '22:00', defaultEnd: '06:00', totalCents,
  entries: [{ personId, name, positionId: 'pos1', positionName: 'Mainfloor 1', start: '22:00', end: '06:00' }],
  createdAt: '2026-11-28T23:00:00.000Z', updatedAt,
});

const local: AppData = {
  version: 2,
  team: [{ id: 'p1', name: 'Luis' }, { id: 'p2', name: 'Simon' }],
  positions: [{ id: 'pos1', name: 'Mainfloor 1' }],
  shifts: [shift('s1', '2026-11-29T06:00:00.000Z')],
};

const now = new Date('2026-12-01T20:00:00.000Z');

describe('createBackup / parseBackup', () => {
  test('round-trips all data in the schichtbuch envelope', () => {
    const text = createBackup(local, now);
    const env = JSON.parse(text);
    expect(env).toMatchObject({ app: 'schichtbuch', kind: 'backup', version: 2, exportedAt: now.toISOString() });
    expect(parseBackup(text)).toEqual({ ok: true, data: local });
  });

  test('names the file after the local date', () => {
    expect(backupFileName(new Date(2026, 11, 1, 20, 0))).toBe('schichtbuch-backup-2026-12-01.json');
  });

  test.each([
    ['not json', 'Datum;Name;Position'],
    ['empty object', '{}'],
    ['wrong app', JSON.stringify({ app: 'other', kind: 'backup', version: 2, data: local })],
    ['wrong kind', JSON.stringify({ app: 'schichtbuch', kind: 'export', version: 2, data: local })],
    ['wrong version', JSON.stringify({ app: 'schichtbuch', kind: 'backup', version: 1, data: local })],
    ['missing arrays', JSON.stringify({ app: 'schichtbuch', kind: 'backup', version: 2, data: { version: 2, team: [] } })],
    ['bad person', JSON.stringify({ app: 'schichtbuch', kind: 'backup', version: 2, data: { ...local, team: [{ id: 1, name: 'X' }] } })],
    ['bad shift entry', JSON.stringify({ app: 'schichtbuch', kind: 'backup', version: 2, data: { ...local, shifts: [{ ...shift('s9', 'x'), entries: [{ personId: 'p1' }] }] } })],
  ])('rejects %s', (_label, text) => {
    const result = parseBackup(text);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.length).toBeGreaterThan(0);
  });
});

describe('mergeBackup', () => {
  test('adds new people, positions and shifts by id and keeps local names and order', () => {
    const incoming: AppData = {
      version: 2,
      team: [{ id: 'p3', name: 'Annabelle' }, { id: 'p1', name: 'Luis S.' }],
      positions: [{ id: 'pos2', name: 'Boiler 1' }, { id: 'pos1', name: 'MF1' }],
      shifts: [shift('s2', '2026-11-30T06:00:00.000Z')],
    };
    const { data, summary } = mergeBackup(local, incoming);
    expect(data.team).toEqual([{ id: 'p1', name: 'Luis' }, { id: 'p2', name: 'Simon' }, { id: 'p3', name: 'Annabelle' }]);
    expect(data.positions).toEqual([{ id: 'pos1', name: 'Mainfloor 1' }, { id: 'pos2', name: 'Boiler 1' }]);
    expect(data.shifts.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(summary).toEqual({ people: { added: 1 }, positions: { added: 1 }, shifts: { added: 1, updated: 0, unchanged: 0 } });
  });

  test('a newer shift from the backup replaces the local one, an older or equal one does not', () => {
    const newer = mergeBackup(local, { ...local, shifts: [shift('s1', '2026-11-30T10:00:00.000Z', 5000)] });
    expect(newer.data.shifts[0].totalCents).toBe(5000);
    expect(newer.summary.shifts).toEqual({ added: 0, updated: 1, unchanged: 0 });

    const older = mergeBackup(local, { ...local, shifts: [shift('s1', '2026-11-28T10:00:00.000Z', 5000)] });
    expect(older.data.shifts[0].totalCents).toBe(1000);
    expect(older.summary.shifts).toEqual({ added: 0, updated: 0, unchanged: 1 });
  });

  test('importing the same backup twice changes nothing', () => {
    const incoming: AppData = { ...local, team: [...local.team, { id: 'p3', name: 'Annabelle' }], shifts: [...local.shifts, shift('s2', '2026-11-30T06:00:00.000Z')] };
    const once = mergeBackup(local, incoming).data;
    const twice = mergeBackup(once, incoming);
    expect(twice.data).toEqual(once);
    expect(twice.summary).toEqual({ people: { added: 0 }, positions: { added: 0 }, shifts: { added: 0, updated: 0, unchanged: 2 } });
  });

  test('two people with the same name but different ids both stay', () => {
    const { data } = mergeBackup(local, { ...local, team: [{ id: 'p9', name: 'Luis' }] });
    expect(data.team.filter((p) => p.name === 'Luis').map((p) => p.id)).toEqual(['p1', 'p9']);
  });

  test('shifts with entries for people not in the team are kept with their snapshot names', () => {
    const { data } = mergeBackup(local, { ...local, team: [], shifts: [shift('s3', '2026-11-30T06:00:00.000Z', 1000, 'gone', 'Mara')] });
    expect(data.shifts.find((s) => s.id === 's3')?.entries[0]).toMatchObject({ personId: 'gone', name: 'Mara' });
    expect(data.team.map((p) => p.id)).toEqual(['p1', 'p2']);
  });
});

describe('backup reminder', () => {
  test('is due when there are shifts and no backup yet', () => {
    expect(backupDue(null, now, true)).toBe(true);
  });
  test('is not due without shifts', () => {
    expect(backupDue(null, now, false)).toBe(false);
  });
  test('is due from 14 days on', () => {
    expect(backupDue('2026-11-18T20:00:00.000Z', now, true)).toBe(false);
    expect(backupDue('2026-11-17T20:00:00.000Z', now, true)).toBe(true);
  });
  test('counts whole days since the last backup', () => {
    expect(daysSince('2026-11-08T21:00:00.000Z', now)).toBe(22);
    expect(daysSince('2026-12-01T08:00:00.000Z', now)).toBe(0);
  });
});

describe('backup with per-shift order', () => {
  test('keeps a saved person order and still accepts shifts without one', () => {
    const withOrder: AppData = { ...local, shifts: [{ ...local.shifts[0], personOrder: ['p2', 'p1'] }] };
    expect(parseBackup(createBackup(withOrder, now))).toEqual({ ok: true, data: withOrder });
    expect(parseBackup(createBackup(local, now)).ok).toBe(true);
  });

  test('rejects a person order that is not a list of ids', () => {
    const bad = JSON.stringify({ app: 'schichtbuch', kind: 'backup', version: 2, data: { ...local, shifts: [{ ...local.shifts[0], personOrder: [1, 2] }] } });
    expect(parseBackup(bad).ok).toBe(false);
  });
});
