import { describe, expect, test } from 'vitest';
import { entryMinutes, shiftMinutes, shiftShares } from './shift';
import type { Shift, ShiftEntry } from './types';

const entry = (start: string, end: string, i = 0): ShiftEntry => ({
  personId: `p${i}`, name: `P${i}`, positionId: null, positionName: null, start, end,
});
const shift = (entries: ShiftEntry[], totalCents: number): Shift => ({
  id: 's', date: '2026-11-28', defaultStart: '22:00', defaultEnd: '06:00',
  totalCents, entries, createdAt: '', updatedAt: '',
});

describe('shift math', () => {
  test('entryMinutes and shiftMinutes', () => {
    expect(entryMinutes(entry('22:00', '06:00'))).toBe(480);
    expect(shiftMinutes(shift([entry('22:00', '06:00'), entry('00:00', '04:00', 1)], 0))).toBe(720);
  });
  test('shiftShares splits by minutes, exact to the cent', () => {
    const s = shift([
      entry('22:00', '06:00', 0), entry('22:00', '04:00', 1),
      entry('22:00', '05:30', 2), entry('00:00', '04:00', 3),
    ], 18650);
    const shares = shiftShares(s);
    expect(shares).toEqual([5851, 4388, 5485, 2926]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(18650);
  });
});
