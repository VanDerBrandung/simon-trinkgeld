import { entryMinutes, shiftShares } from './shift';
import type { AppData } from './types';

export type PeriodPreset = 'thisMonth' | 'lastMonth' | 'last3Months' | 'custom';

export const NO_POSITION = '__none__';

export type PersonStats = {
  personId: string;
  name: string;
  shifts: number;
  minutes: number;
  cents: number;
  /** Shift count per column key (positionId or NO_POSITION). */
  byPosition: Record<string, number>;
  entries: {
    shiftId: string;
    date: string;
    positionName: string | null;
    start: string;
    end: string;
    minutes: number;
    cents: number;
  }[];
};

export type Analysis = {
  from: string;
  to: string;
  shiftCount: number;
  totalMinutes: number;
  totalCents: number;
  columns: { key: string; name: string }[];
  people: PersonStats[];
};

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

function daysInMonth(y: number, m: number): number {
  if (m === 2) return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

/** Shifts a (year, month) by `delta` months, month 1-12. */
function addMonths(y: number, m: number, delta: number): { y: number; m: number } {
  const idx = y * 12 + (m - 1) + delta;
  return { y: Math.floor(idx / 12), m: (idx % 12) + 1 };
}

function monthStart(p: { y: number; m: number }): string {
  return iso(p.y, p.m, 1);
}
function monthEnd(p: { y: number; m: number }): string {
  return iso(p.y, p.m, daysInMonth(p.y, p.m));
}

/** Inclusive ISO date range for a preset, computed from the date string parts. */
export function periodRange(
  preset: PeriodPreset,
  today: string,
  custom?: { from: string; to: string },
): { from: string; to: string } {
  if (preset === 'custom' && custom) return { from: custom.from, to: custom.to };
  const [y, m] = today.split('-').map(Number);
  const cur = { y, m };
  if (preset === 'lastMonth') {
    const p = addMonths(y, m, -1);
    return { from: monthStart(p), to: monthEnd(p) };
  }
  if (preset === 'last3Months') {
    return { from: monthStart(addMonths(y, m, -2)), to: monthEnd(cur) };
  }
  return { from: monthStart(cur), to: monthEnd(cur) };
}

export function analyze(d: AppData, from: string, to: string): Analysis {
  const shifts = d.shifts
    .filter((s) => s.date >= from && s.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  const columns: { key: string; name: string }[] = d.positions.map((p) => ({ key: p.id, name: p.name }));
  const colKeys = new Set(columns.map((c) => c.key));
  const people = new Map<string, PersonStats>();
  for (const p of d.team) {
    people.set(p.id, { personId: p.id, name: p.name, shifts: 0, minutes: 0, cents: 0, byPosition: {}, entries: [] });
  }

  let totalMinutes = 0;
  let totalCents = 0;
  const former: { key: string; name: string }[] = [];

  for (const s of shifts) {
    const shares = shiftShares(s);
    s.entries.forEach((e, i) => {
      let ps = people.get(e.personId);
      if (!ps) {
        ps = { personId: e.personId, name: e.name, shifts: 0, minutes: 0, cents: 0, byPosition: {}, entries: [] };
        people.set(e.personId, ps);
      }
      const minutes = entryMinutes(e);
      const cents = shares[i];
      const key = e.positionId ?? NO_POSITION;
      if (e.positionId !== null && !colKeys.has(key)) {
        colKeys.add(key);
        former.push({ key, name: e.positionName ?? '' });
      }
      ps.shifts += 1;
      ps.minutes += minutes;
      ps.cents += cents;
      ps.byPosition[key] = (ps.byPosition[key] ?? 0) + 1;
      ps.entries.push({
        shiftId: s.id, date: s.date, positionName: e.positionName, start: e.start, end: e.end, minutes, cents,
      });
      totalMinutes += minutes;
      totalCents += cents;
    });
  }

  return {
    from,
    to,
    shiftCount: shifts.length,
    totalMinutes,
    totalCents,
    columns: [...columns, ...former, { key: NO_POSITION, name: 'ohne' }],
    people: [...people.values()],
  };
}
