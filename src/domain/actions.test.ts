import { describe, expect, test } from 'vitest';
import {
  DEFAULT_TIMES, SEED_POSITIONS, addPerson, addPosition, createShift, deleteShift, emptyData,
  lastDefaults, moveTeamMember, movePosition, removePerson, removePosition, renamePerson,
  setAttendance, setEntryPosition, setEntryTimes, setShiftDate, setShiftDefaults, setTotal,
  sortedShifts,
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
    const edited = setEntryTimes(data, shiftId, base.team[0].id, '20:00', '04:00');
    const before = structuredClone(edited.shifts);
    const renamed = renamePerson(edited, base.team[0].id, 'Annika');
    const removed = removePerson(renamed, base.team[1].id);
    expect(removed.shifts).toEqual(before);
    expect(removed.team.map((p) => p.name)).toEqual(['Annika']);
  });
});

describe('positions', () => {
  test('emptyData is seeded with the default positions', () => {
    expect(emptyData().positions.map((p) => p.name)).toEqual(SEED_POSITIONS);
    expect(SEED_POSITIONS).toEqual([
      'Mainfloor 1', 'Mainfloor 2', 'Mainfloor 3', 'Mainfloor 4', 'Mainfloor 5',
      'Boiler 1', 'Boiler 2', 'Boiler 3', 'Boiler 4',
    ]);
    expect(emptyData().version).toBe(2);
  });

  test('addPosition trims and ignores empty names', () => {
    const d = addPosition(addPosition(emptyData(), ' Garderobe '), '  ');
    expect(d.positions.map((p) => p.name)).toEqual([...SEED_POSITIONS, 'Garderobe']);
  });

  test('movePosition reorders', () => {
    const d = movePosition(emptyData(), 0, 2);
    expect(d.positions.slice(0, 3).map((p) => p.name)).toEqual(['Mainfloor 2', 'Mainfloor 3', 'Mainfloor 1']);
  });

  test('removePosition leaves existing shift entries untouched', () => {
    const base = team('Anna');
    const posId = base.positions[0].id;
    let { data, shiftId } = createShift(base, '2026-11-28', ids(base));
    data = setEntryPosition(data, shiftId, base.team[0].id, posId);
    const before = structuredClone(data.shifts);
    const removed = removePosition(data, posId);
    expect(removed.positions.find((p) => p.id === posId)).toBeUndefined();
    expect(removed.shifts).toEqual(before);
  });

  test('setEntryPosition stores id and name snapshot; null clears both', () => {
    const base = team('Anna');
    const pos = base.positions[5];
    let { data, shiftId } = createShift(base, '2026-11-28', ids(base));
    data = setEntryPosition(data, shiftId, base.team[0].id, pos.id);
    expect(data.shifts[0].entries[0]).toMatchObject({ positionId: pos.id, positionName: 'Boiler 1' });
    data = setEntryPosition(data, shiftId, base.team[0].id, null);
    expect(data.shifts[0].entries[0]).toMatchObject({ positionId: null, positionName: null });
  });
});

describe('shifts', () => {
  test('first createShift uses default times, team order and no position', () => {
    const base = team('Anna', 'Ben', 'Carla');
    const [a, , c] = ids(base);
    expect(lastDefaults(base)).toEqual(DEFAULT_TIMES);
    const { data, shiftId } = createShift(base, '2026-11-28', [c, a]);
    const shift = data.shifts.find((s) => s.id === shiftId)!;
    expect(shift.date).toBe('2026-11-28');
    expect(shift.totalCents).toBe(0);
    expect(shift.defaultStart).toBe('22:00');
    expect(shift.defaultEnd).toBe('06:00');
    expect(shift.entries).toEqual([
      { personId: a, name: 'Anna', positionId: null, positionName: null, start: '22:00', end: '06:00' },
      { personId: c, name: 'Carla', positionId: null, positionName: null, start: '22:00', end: '06:00' },
    ]);
  });

  test('a new shift copies the defaults of the most recently created shift', () => {
    const base = team('Anna');
    let { data, shiftId } = createShift(base, '2026-11-28', ids(base));
    data = setShiftDefaults(data, shiftId, '21:00', '05:00');
    expect(lastDefaults(data)).toEqual({ start: '21:00', end: '05:00' });
    const next = createShift(data, '2026-11-29', ids(base));
    const s = next.data.shifts.find((x) => x.id === next.shiftId)!;
    expect([s.defaultStart, s.defaultEnd]).toEqual(['21:00', '05:00']);
    expect([s.entries[0].start, s.entries[0].end]).toEqual(['21:00', '05:00']);
  });

  test('setShiftDefaults moves entries on the old default, keeps individually changed ones', () => {
    const base = team('Anna', 'Ben');
    const [a, b] = ids(base);
    let { data, shiftId } = createShift(base, '2026-11-28', [a, b]);
    data = setEntryTimes(data, shiftId, b, '23:00', '03:00');
    data = setShiftDefaults(data, shiftId, '21:00', '05:00');
    const s = data.shifts[0];
    expect([s.defaultStart, s.defaultEnd]).toEqual(['21:00', '05:00']);
    expect(s.entries[0]).toMatchObject({ start: '21:00', end: '05:00' });
    expect(s.entries[1]).toMatchObject({ start: '23:00', end: '03:00' });
  });

  test('setEntryTimes ignores empty or invalid values', () => {
    const base = team('Anna');
    const { data, shiftId } = createShift(base, '2026-11-28', ids(base));
    const pid = base.team[0].id;
    expect(setEntryTimes(data, shiftId, pid, '', '06:00')).toBe(data);
    expect(setEntryTimes(data, shiftId, pid, '22:00', '25:00')).toBe(data);
    const ok = setEntryTimes(data, shiftId, pid, '20:15', '02:00');
    expect(ok.shifts[0].entries[0]).toMatchObject({ start: '20:15', end: '02:00' });
  });

  test('setAttendance keeps stayers, drops removed, adds newcomers with shift defaults in team order', () => {
    const base = team('Anna', 'Ben', 'Carla');
    const [a, b, c] = ids(base);
    let { data, shiftId } = createShift(base, '2026-11-28', [a, c]);
    data = setEntryTimes(data, shiftId, c, '20:00', '02:00');
    data = setEntryPosition(data, shiftId, c, base.positions[0].id);
    data = setShiftDefaults(data, shiftId, '21:00', '05:00');
    data = setAttendance(data, shiftId, [c, b]);
    expect(data.shifts[0].entries).toEqual([
      { personId: b, name: 'Ben', positionId: null, positionName: null, start: '21:00', end: '05:00' },
      {
        personId: c, name: 'Carla', positionId: base.positions[0].id, positionName: 'Mainfloor 1',
        start: '20:00', end: '02:00',
      },
    ]);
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
