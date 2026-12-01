import { describe, expect, test } from 'vitest';
import {
  addPerson, createShift, deleteShift, emptyData, moveTeamMember, removePerson,
  renamePerson, setAttendance, setHours, setShiftDate, setTotal, sortedShifts,
} from './actions';
import type { AppData } from './types';

function team(...names: string[]): AppData {
  return names.reduce((d, n) => addPerson(d, n), emptyData());
}
const ids = (d: AppData) => d.team.map((p) => p.id);

describe('team', () => {
  test('addPerson trims and ignores empty names', () => {
    const d = addPerson(addPerson(emptyData(), '  Anna '), '   ');
    expect(d.team.map((p) => p.name)).toEqual(['Anna']);
  });

  test('moveTeamMember moves an entry to a new index', () => {
    const d = moveTeamMember(team('A', 'B', 'C'), 0, 2);
    expect(d.team.map((p) => p.name)).toEqual(['B', 'C', 'A']);
  });

  test('removing or renaming a member leaves existing shifts unchanged', () => {
    const base = team('Anna', 'Ben');
    const { data, shiftId } = createShift(base, '2026-11-28', ids(base));
    const withHours = setHours(data, shiftId, base.team[0].id, 8);
    const before = structuredClone(withHours.shifts);
    const renamed = renamePerson(withHours, base.team[0].id, 'Annika');
    const removed = removePerson(renamed, base.team[1].id);
    expect(removed.shifts).toEqual(before);
    expect(removed.team.map((p) => p.name)).toEqual(['Annika']);
  });
});

describe('shifts', () => {
  test('createShift uses team order, zero hours and name snapshots', () => {
    const base = team('Anna', 'Ben', 'Carla');
    const [a, b, c] = ids(base);
    const { data, shiftId } = createShift(base, '2026-11-28', [c, a]);
    const shift = data.shifts.find((s) => s.id === shiftId)!;
    expect(shift.date).toBe('2026-11-28');
    expect(shift.totalCents).toBe(0);
    expect(shift.entries).toEqual([
      { personId: a, name: 'Anna', hours: 0 },
      { personId: c, name: 'Carla', hours: 0 },
    ]);
    expect(b).toBeDefined();
  });

  test('setAttendance keeps hours of stayers, drops removed, adds new in team order', () => {
    const base = team('Anna', 'Ben', 'Carla');
    const [a, b, c] = ids(base);
    let { data, shiftId } = createShift(base, '2026-11-28', [a, c]);
    data = setHours(data, shiftId, c, 6);
    data = setAttendance(data, shiftId, [c, b]);
    expect(data.shifts[0].entries).toEqual([
      { personId: b, name: 'Ben', hours: 0 },
      { personId: c, name: 'Carla', hours: 6 },
    ]);
  });

  test('setHours rounds to two decimals and bumps updatedAt', () => {
    const base = team('Anna');
    const { data, shiftId } = createShift(base, '2026-11-28', ids(base));
    const old = { ...data.shifts[0], updatedAt: '2000-01-01T00:00:00.000Z' };
    const next = setHours({ ...data, shifts: [old] }, shiftId, base.team[0].id, 7.333);
    expect(next.shifts[0].entries[0].hours).toBe(7.33);
    expect(next.shifts[0].updatedAt).not.toBe(old.updatedAt);
  });

  test('setTotal, setShiftDate and deleteShift', () => {
    const base = team('Anna');
    let { data, shiftId } = createShift(base, '2026-11-28', ids(base));
    data = setTotal(data, shiftId, 18650);
    data = setShiftDate(data, shiftId, '2026-11-27');
    expect(data.shifts[0].totalCents).toBe(18650);
    expect(data.shifts[0].date).toBe('2026-11-27');
    expect(deleteShift(data, shiftId).shifts).toEqual([]);
  });

  test('sortedShifts orders by date desc, then createdAt desc', () => {
    const base = team('Anna');
    let d = createShift(base, '2026-11-26', []).data;
    d = createShift(d, '2026-11-28', []).data;
    d = createShift(d, '2026-11-28', []).data;
    d = { ...d, shifts: d.shifts.map((s, i) => ({ ...s, createdAt: `2026-12-01T00:00:0${i}.000Z` })) };
    expect(sortedShifts(d).map((s) => s.createdAt)).toEqual([
      '2026-12-01T00:00:02.000Z', '2026-12-01T00:00:01.000Z', '2026-12-01T00:00:00.000Z',
    ]);
  });
});
