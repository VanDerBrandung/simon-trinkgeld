import { describe, expect, it } from 'vitest';
import {
  addPerson, addPosition, createShift, emptyData, removePerson, removePosition,
  setEntryPosition, setEntryTimes, setTotal, setShiftDate,
} from './actions';
import { analyze, NO_POSITION, periodRange } from './analytics';
import { shiftShares } from './shift';
import type { AppData } from './types';

describe('periodRange', () => {
  it('lastMonth in January returns December of the previous year', () => {
    expect(periodRange('lastMonth', '2027-01-15')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
  it('thisMonth handles February', () => {
    expect(periodRange('thisMonth', '2026-02-10')).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });
  it('thisMonth handles leap-year February', () => {
    expect(periodRange('thisMonth', '2028-02-10')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
  });
  it('last3Months spans two months back to end of current month', () => {
    expect(periodRange('last3Months', '2026-12-01')).toEqual({ from: '2026-10-01', to: '2026-12-31' });
    expect(periodRange('last3Months', '2027-02-10')).toEqual({ from: '2026-12-01', to: '2027-02-28' });
  });
  it('custom passes through', () => {
    expect(periodRange('custom', '2026-12-01', { from: '2026-01-05', to: '2026-03-04' }))
      .toEqual({ from: '2026-01-05', to: '2026-03-04' });
  });
});

function setup() {
  let d: AppData = emptyData();
  d = addPerson(d, 'Alex');
  d = addPerson(d, 'Bea');
  d = addPerson(d, 'Cem');
  return d;
}

describe('analyze', () => {
  it('filters by shift.date inclusive, overnight shift stays in its period', () => {
    let d = setup();
    const ids = d.team.map((p) => p.id);
    const a = createShift(d, '2026-11-30', ids); d = a.data;
    const b = createShift(d, '2026-12-01', ids); d = b.data;
    const c = createShift(d, '2026-10-31', ids); d = c.data;
    const nov = analyze(d, '2026-11-01', '2026-11-30');
    expect(nov.shiftCount).toBe(1);
    expect(nov.people[0].shifts).toBe(1);
    expect(nov.people[0].minutes).toBe(480);
    expect(nov.people[0].entries[0].date).toBe('2026-11-30');
    expect(analyze(d, '2026-11-30', '2026-12-01').shiftCount).toBe(2);
  });

  it('includes team members without shifts with zeros', () => {
    let d = setup();
    const s = createShift(d, '2026-11-10', [d.team[0].id]); d = s.data;
    const r = analyze(d, '2026-11-01', '2026-11-30');
    expect(r.people.map((p) => p.name)).toEqual(['Alex', 'Bea', 'Cem']);
    expect(r.people[1]).toMatchObject({ shifts: 0, minutes: 0, cents: 0, entries: [] });
  });

  it('shows removed members and deleted positions under snapshot names', () => {
    let d = setup();
    d = addPosition(d, 'Bar X');
    const pos = d.positions[d.positions.length - 1];
    const ids = d.team.map((p) => p.id);
    const s = createShift(d, '2026-11-10', ids); d = s.data;
    const bea = d.team[1].id;
    d = setEntryPosition(d, s.shiftId, bea, pos.id);
    d = setTotal(d, s.shiftId, 3000);
    d = removePerson(d, bea);
    d = removePosition(d, pos.id);
    const r = analyze(d, '2026-11-01', '2026-11-30');
    expect(r.people.map((p) => p.name)).toEqual(['Alex', 'Cem', 'Bea']);
    expect(r.people[2].shifts).toBe(1);
    expect(r.columns.map((c) => c.name)).toEqual([...d.positions.map((p) => p.name), 'Bar X', 'ohne']);
    expect(r.columns[r.columns.length - 2].key).toBe(pos.id);
    expect(r.people[2].byPosition[pos.id]).toBe(1);
    expect(r.people[2].entries[0].positionName).toBe('Bar X');
  });

  it('keeps two people named Alex with different ids as separate rows', () => {
    let d = emptyData();
    d = addPerson(d, 'Alex');
    d = addPerson(d, 'Alex');
    const s = createShift(d, '2026-11-10', d.team.map((p) => p.id)); d = s.data;
    const r = analyze(d, '2026-11-01', '2026-11-30');
    expect(r.people).toHaveLength(2);
    expect(r.people[0].personId).not.toBe(r.people[1].personId);
    expect(r.people.every((p) => p.shifts === 1)).toBe(true);
  });

  it('counts byPosition including NO_POSITION and totals equal shiftShares sums', () => {
    let d = setup();
    const ids = d.team.map((p) => p.id);
    const s1 = createShift(d, '2026-11-10', ids); d = s1.data;
    const s2 = createShift(d, '2026-11-12', ids.slice(0, 2)); d = s2.data;
    const p0 = d.positions[0].id;
    d = setEntryPosition(d, s1.shiftId, ids[0], p0);
    d = setEntryPosition(d, s2.shiftId, ids[0], p0);
    d = setEntryTimes(d, s1.shiftId, ids[1], '20:00', '06:00');
    d = setTotal(d, s1.shiftId, 10001);
    d = setTotal(d, s2.shiftId, 777);
    const r = analyze(d, '2026-11-01', '2026-11-30');
    expect(r.columns[r.columns.length - 1]).toEqual({ key: NO_POSITION, name: 'ohne' });
    expect(r.people[0].byPosition[p0]).toBe(2);
    expect(r.people[1].byPosition[NO_POSITION]).toBe(2);
    const expectedCents = d.shifts.flatMap((s) => shiftShares(s)).reduce((a, b) => a + b, 0);
    expect(r.totalCents).toBe(expectedCents);
    expect(r.totalCents).toBe(10778);
    expect(r.people.reduce((a, p) => a + p.cents, 0)).toBe(10778);
    expect(r.totalMinutes).toBe(r.people.reduce((a, p) => a + p.minutes, 0));
    expect(r.people[1].minutes).toBe(600 + 480);
  });

  it('ignores shifts outside range after date change', () => {
    let d = setup();
    const s = createShift(d, '2026-11-10', [d.team[0].id]); d = s.data;
    d = setShiftDate(d, s.shiftId, '2027-01-01');
    expect(analyze(d, '2026-11-01', '2026-11-30').shiftCount).toBe(0);
  });
});
