import type { AppData, Shift } from './types';

const now = () => new Date().toISOString();
const newId = () => crypto.randomUUID();
const round2 = (n: number) => Math.round(n * 100) / 100;

export function emptyData(): AppData {
  return { version: 1, team: [], shifts: [] };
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

function updateShift(d: AppData, shiftId: string, fn: (s: Shift) => Shift): AppData {
  return { ...d, shifts: d.shifts.map((s) => (s.id === shiftId ? { ...fn(s), updatedAt: now() } : s)) };
}

export function createShift(d: AppData, date: string, personIds: string[]): { data: AppData; shiftId: string } {
  const id = newId();
  const stamp = now();
  const entries = d.team
    .filter((p) => personIds.includes(p.id))
    .map((p) => ({ personId: p.id, name: p.name, hours: 0 }));
  const shift: Shift = { id, date, totalCents: 0, entries, createdAt: stamp, updatedAt: stamp };
  return { data: { ...d, shifts: [...d.shifts, shift] }, shiftId: id };
}

/** Sets who worked. Keeps existing entries (and their hours/name snapshot), adds new people, orders by current team order. */
export function setAttendance(d: AppData, shiftId: string, personIds: string[]): AppData {
  return updateShift(d, shiftId, (s) => {
    const existing = new Map(s.entries.map((e) => [e.personId, e]));
    const teamOrder = new Map(d.team.map((p, i) => [p.id, i]));
    const entries = personIds
      .map((id) => existing.get(id) ?? (() => {
        const p = d.team.find((t) => t.id === id);
        return p ? { personId: p.id, name: p.name, hours: 0 } : undefined;
      })())
      .filter((e): e is NonNullable<typeof e> => e !== undefined)
      .sort((a, b) => (teamOrder.get(a.personId) ?? Infinity) - (teamOrder.get(b.personId) ?? Infinity));
    return { ...s, entries };
  });
}

export function setHours(d: AppData, shiftId: string, personId: string, hours: number): AppData {
  const value = round2(Math.max(0, hours));
  return updateShift(d, shiftId, (s) => ({
    ...s,
    entries: s.entries.map((e) => (e.personId === personId ? { ...e, hours: value } : e)),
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
