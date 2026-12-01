import { allocate } from './allocate';
import { durationMinutes } from './time';
import type { Shift, ShiftEntry } from './types';

export function entryMinutes(e: ShiftEntry): number {
  return durationMinutes(e.start, e.end);
}

export function shiftMinutes(s: Shift): number {
  return s.entries.reduce((sum, e) => sum + entryMinutes(e), 0);
}

/** Tip share in cents per entry, weighted by minutes worked. */
export function shiftShares(s: Shift): number[] {
  return allocate(s.totalCents, s.entries.map(entryMinutes));
}
