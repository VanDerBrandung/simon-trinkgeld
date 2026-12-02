import { parseTime } from './time';
import type { AppData, Shift, ShiftEntry } from './types';

const now = () => new Date().toISOString();
const newId = () => crypto.randomUUID();

export const DEFAULT_TIMES = { start: '22:00', end: '06:00' };

export const SEED_POSITIONS: string[] = [
  'Mainfloor 1', 'Mainfloor 2', 'Mainfloor 3', 'Mainfloor 4', 'Mainfloor 5',
  'Boiler 1', 'Boiler 2', 'Boiler 3', 'Boiler 4',
];

export function emptyData(): AppData {
  return {
    version: 2,
    team: [],
    positions: SEED_POSITIONS.map((name) => ({ id: newId(), name })),
    shifts: [],
  };
}

export function addPerson(d: AppData, name: string): AppData {
  const trimmed = name.trim();
  if (!trimmed) return d;
  return { ...d, team: [...d.team, { id: newId(), name: trimmed }] };
}

export function removePerson(d: AppData, id: string): AppData {
  return { ...d, team: d.team.filter((p) => p.id !== id) };
}

export function renamePerson(d: AppData, id: string, name: string): AppData {
  const trimmed = name.trim();
  if (!trimmed) return d;
  return { ...d, team: d.team.map((p) => (p.id === id ? { ...p, name: trimmed } : p)) };
}

export function moveTeamMember(d: AppData, from: number, to: number): AppData {
  const team = d.team.slice();
  const [moved] = team.splice(from, 1);
  if (!moved) return d;
  team.splice(to, 0, moved);
  return { ...d, team };
}

export function addPosition(d: AppData, name: string): AppData {
  const trimmed = name.trim();
  if (!trimmed) return d;
  return { ...d, positions: [...d.positions, { id: newId(), name: trimmed }] };
}

export function removePosition(d: AppData, id: string): AppData {
  return { ...d, positions: d.positions.filter((p) => p.id !== id) };
}

export function movePosition(d: AppData, from: number, to: number): AppData {
  const positions = d.positions.slice();
  const [moved] = positions.splice(from, 1);
  if (!moved) return d;
  positions.splice(to, 0, moved);
  return { ...d, positions };
}

function updateShift(d: AppData, shiftId: string, fn: (s: Shift) => Shift): AppData {
  return { ...d, shifts: d.shifts.map((s) => (s.id === shiftId ? { ...fn(s), updatedAt: now() } : s)) };
}

/** Default times of the most recently created shift, or the first-ever defaults. */
export function lastDefaults(d: AppData): { start: string; end: string } {
  let latest: Shift | undefined;
  for (const s of d.shifts) {
    if (!latest || s.createdAt >= latest.createdAt) latest = s;
  }
  return latest ? { start: latest.defaultStart, end: latest.defaultEnd } : { ...DEFAULT_TIMES };
}

function newEntry(p: { id: string; name: string }, start: string, end: string): ShiftEntry {
  return { personId: p.id, name: p.name, positionId: null, positionName: null, start, end };
}

export function createShift(d: AppData, date: string, personIds: string[]): { data: AppData; shiftId: string } {
  const id = newId();
  const stamp = now();
  const { start, end } = lastDefaults(d);
  const entries = d.team.filter((p) => personIds.includes(p.id)).map((p) => newEntry(p, start, end));
  const shift: Shift = {
    id, date, defaultStart: start, defaultEnd: end, totalCents: 0, entries,
    personOrder: d.team.map((p) => p.id), createdAt: stamp, updatedAt: stamp,
  };
  return { data: { ...d, shifts: [...d.shifts, shift] }, shiftId: id };
}

/**
 * People shown for a shift, in the shift's own order: its saved order first, then
 * team members added later (team order), then former members who worked it.
 */
export function shiftPeople(d: AppData, s: Shift): { id: string; name: string }[] {
  const names = new Map<string, string>();
  for (const e of s.entries) names.set(e.personId, e.name);
  for (const p of d.team) names.set(p.id, p.name);
  const order: string[] = [];
  const seen = new Set<string>();
  const push = (id: string) => {
    if (names.has(id) && !seen.has(id)) { seen.add(id); order.push(id); }
  };
  (s.personOrder ?? []).forEach(push);
  d.team.forEach((p) => push(p.id));
  s.entries.forEach((e) => push(e.personId));
  return order.map((id) => ({ id, name: names.get(id)! }));
}

function withOrder(s: Shift, order: string[]): Shift {
  const rank = new Map(order.map((id, i) => [id, i]));
  const entries = s.entries.slice().sort((a, b) => (rank.get(a.personId) ?? Infinity) - (rank.get(b.personId) ?? Infinity));
  return { ...s, personOrder: order, entries };
}

/** Moves a person within the shift's list (everyone shown for the shift, working or not). The team order is not touched. */
export function moveShiftPerson(d: AppData, shiftId: string, from: number, to: number): AppData {
  const shift = d.shifts.find((s) => s.id === shiftId);
  if (!shift) return d;
  const order = shiftPeople(d, shift).map((p) => p.id);
  const [moved] = order.splice(from, 1);
  if (moved === undefined) return d;
  order.splice(to, 0, moved);
  return updateShift(d, shiftId, (s) => withOrder(s, order));
}

/** Moves a working person among the shift's entries; people not working keep their places in the shift order. */
export function moveShiftEntry(d: AppData, shiftId: string, from: number, to: number): AppData {
  const shift = d.shifts.find((s) => s.id === shiftId);
  if (!shift) return d;
  const working = shift.entries.map((e) => e.personId);
  const [moved] = working.splice(from, 1);
  if (moved === undefined) return d;
  working.splice(to, 0, moved);
  const workingSet = new Set(working);
  let next = 0;
  const order = shiftPeople(d, shift).map((p) => p.id).map((id) => (workingSet.has(id) ? working[next++] : id));
  return updateShift(d, shiftId, (s) => withOrder(s, order));
}

/** Sets who worked. Keeps existing entries (times, position, name snapshot), adds newcomers with the shift defaults, orders by the shift's own order. */
export function setAttendance(d: AppData, shiftId: string, personIds: string[]): AppData {
  return updateShift(d, shiftId, (s) => {
    const existing = new Map(s.entries.map((e) => [e.personId, e]));
    const order = shiftPeople(d, s).map((p) => p.id);
    const rank = new Map(order.map((id, i) => [id, i]));
    const entries = personIds
      .map((id) => {
        const kept = existing.get(id);
        if (kept) return kept;
        const p = d.team.find((t) => t.id === id);
        return p ? newEntry(p, s.defaultStart, s.defaultEnd) : undefined;
      })
      .filter((e): e is ShiftEntry => e !== undefined)
      .sort((a, b) => (rank.get(a.personId) ?? Infinity) - (rank.get(b.personId) ?? Infinity));
    return { ...s, entries };
  });
}

/** Sets one entry's times. Empty/invalid values (e.g. a cleared native time input) are ignored. */
export function setEntryTimes(d: AppData, shiftId: string, personId: string, start: string, end: string): AppData {
  if (parseTime(start) === null || parseTime(end) === null) return d;
  return updateShift(d, shiftId, (s) => ({
    ...s,
    entries: s.entries.map((e) => (e.personId === personId ? { ...e, start, end } : e)),
  }));
}

export function setEntryPosition(d: AppData, shiftId: string, personId: string, positionId: string | null): AppData {
  const position = positionId === null ? null : d.positions.find((p) => p.id === positionId);
  if (position === undefined) return d;
  return updateShift(d, shiftId, (s) => ({
    ...s,
    entries: s.entries.map((e) =>
      e.personId === personId
        ? { ...e, positionId: position?.id ?? null, positionName: position?.name ?? null }
        : e),
  }));
}

/** Changes the shift's default times; entries still on the old default follow, individually changed ones stay. */
export function setShiftDefaults(d: AppData, shiftId: string, start: string, end: string): AppData {
  if (parseTime(start) === null || parseTime(end) === null) return d;
  return updateShift(d, shiftId, (s) => ({
    ...s,
    defaultStart: start,
    defaultEnd: end,
    entries: s.entries.map((e) => ({
      ...e,
      start: e.start === s.defaultStart ? start : e.start,
      end: e.end === s.defaultEnd ? end : e.end,
    })),
  }));
}

export function setTotal(d: AppData, shiftId: string, cents: number): AppData {
  return updateShift(d, shiftId, (s) => ({ ...s, totalCents: Math.max(0, Math.round(cents)) }));
}

export function setShiftDate(d: AppData, shiftId: string, date: string): AppData {
  return updateShift(d, shiftId, (s) => ({ ...s, date }));
}

export function deleteShift(d: AppData, shiftId: string): AppData {
  return { ...d, shifts: d.shifts.filter((s) => s.id !== shiftId) };
}

export function sortedShifts(d: AppData): Shift[] {
  return d.shifts
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}
