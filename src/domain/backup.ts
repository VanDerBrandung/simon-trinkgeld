import type { AppData, Person, Position, Shift, ShiftEntry } from './types';

const APP = 'schichtbuch';
const KIND = 'backup';
const VERSION = 2;
const DAY_MS = 24 * 60 * 60 * 1000;
export const BACKUP_REMINDER_DAYS = 14;

export type MergeSummary = {
  people: { added: number };
  positions: { added: number };
  shifts: { added: number; updated: number; unchanged: number };
};

export type ParseResult = { ok: true; data: AppData } | { ok: false; error: string };

export function createBackup(d: AppData, now: Date): string {
  return JSON.stringify({ app: APP, kind: KIND, version: VERSION, exportedAt: now.toISOString(), data: d }, null, 2);
}

export function backupFileName(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `schichtbuch-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

const isStr = (v: unknown): v is string => typeof v === 'string';
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNamed = (v: unknown): v is Person | Position => isObj(v) && isStr(v.id) && isStr(v.name);
const isEntry = (v: unknown): v is ShiftEntry =>
  isObj(v) && isStr(v.personId) && isStr(v.name) && isStr(v.start) && isStr(v.end)
  && (v.positionId === null || isStr(v.positionId)) && (v.positionName === null || isStr(v.positionName));
const isShift = (v: unknown): v is Shift =>
  isObj(v) && isStr(v.id) && isStr(v.date) && isStr(v.defaultStart) && isStr(v.defaultEnd)
  && typeof v.totalCents === 'number' && Number.isFinite(v.totalCents)
  && isStr(v.createdAt) && isStr(v.updatedAt) && Array.isArray(v.entries) && v.entries.every(isEntry)
  && (v.personOrder === undefined || (Array.isArray(v.personOrder) && v.personOrder.every(isStr)));

/** Reads a backup file. Anything that is not a complete Schichtbuch backup is rejected. */
export function parseBackup(text: string): ParseResult {
  let env: unknown;
  try {
    env = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Die Datei ist kein Schichtbuch-Backup (kein gültiges JSON).' };
  }
  if (!isObj(env) || env.app !== APP || env.kind !== KIND) {
    return { ok: false, error: 'Die Datei ist kein Schichtbuch-Backup.' };
  }
  if (env.version !== VERSION) {
    return { ok: false, error: 'Dieses Backup stammt aus einer anderen App-Version und kann nicht importiert werden.' };
  }
  const d = env.data;
  if (!isObj(d) || d.version !== VERSION || !Array.isArray(d.team) || !Array.isArray(d.positions) || !Array.isArray(d.shifts)) {
    return { ok: false, error: 'Das Backup ist unvollständig.' };
  }
  if (!d.team.every(isNamed) || !d.positions.every(isNamed) || !d.shifts.every(isShift)) {
    return { ok: false, error: 'Das Backup enthält beschädigte Einträge.' };
  }
  return { ok: true, data: { version: 2, team: d.team, positions: d.positions, shifts: d.shifts } };
}

function appendNew<T extends { id: string }>(local: T[], incoming: T[]): { list: T[]; added: number } {
  const known = new Set(local.map((x) => x.id));
  const fresh = incoming.filter((x) => !known.has(x.id) && (known.add(x.id), true));
  return { list: [...local, ...fresh], added: fresh.length };
}

/**
 * Merges a backup into the local data, matching only by id. New ids are added;
 * for shifts present on both sides the later `updatedAt` wins; local people and
 * positions keep their names and order.
 */
export function mergeBackup(local: AppData, incoming: AppData): { data: AppData; summary: MergeSummary } {
  const team = appendNew(local.team, incoming.team);
  const positions = appendNew(local.positions, incoming.positions);

  const incomingById = new Map(incoming.shifts.map((s) => [s.id, s]));
  let updated = 0;
  let unchanged = 0;
  const shifts = local.shifts.map((s) => {
    const other = incomingById.get(s.id);
    if (!other) return s;
    if (other.updatedAt > s.updatedAt) {
      updated += 1;
      return other;
    }
    unchanged += 1;
    return s;
  });
  const localIds = new Set(local.shifts.map((s) => s.id));
  const addedShifts = appendNew([], incoming.shifts.filter((s) => !localIds.has(s.id))).list;

  return {
    data: { ...local, team: team.list, positions: positions.list, shifts: [...shifts, ...addedShifts] },
    summary: {
      people: { added: team.added },
      positions: { added: positions.added },
      shifts: { added: addedShifts.length, updated, unchanged },
    },
  };
}

export function daysSince(lastIso: string, now: Date): number {
  return Math.floor((now.getTime() - new Date(lastIso).getTime()) / DAY_MS);
}

/** A backup is due when there is something to lose and none was made in the last 14 days. */
export function backupDue(lastIso: string | null, now: Date, hasShifts: boolean): boolean {
  if (!hasShifts) return false;
  return lastIso === null || daysSince(lastIso, now) >= BACKUP_REMINDER_DAYS;
}
