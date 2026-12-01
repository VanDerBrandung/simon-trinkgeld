import { expect, test } from 'vitest';
import { allocate } from './allocate';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

test('splits the example shift exactly by hours', () => {
  const shares = allocate(18650, [8, 6, 7.5, 4]);
  expect(shares).toEqual([5851, 4388, 5485, 2926]);
  expect(sum(shares)).toBe(18650);
});

test('gives leftover cents to earlier entries on ties', () => {
  expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
});

test('returns zeros when nobody has hours', () => {
  expect(allocate(1000, [0, 0])).toEqual([0, 0]);
});

test('returns an empty list for an empty shift', () => {
  expect(allocate(1000, [])).toEqual([]);
});

test('gives nothing to people with zero hours', () => {
  expect(allocate(999, [2, 0, 1])).toEqual([666, 0, 333]);
});

test('always distributes exactly the total (random cases)', () => {
  let seed = 42;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let c = 0; c < 200; c++) {
    const total = Math.floor(rand() * 100001);
    const n = 1 + Math.floor(rand() * 12);
    const hours: number[] = Array.from({ length: n }, () => Math.floor(rand() * 49) / 4);
    if (hours.every((h) => h === 0)) hours[0] = 1;
    const shares = allocate(total, hours);
    expect(sum(shares)).toBe(total);
    shares.forEach((s) => expect(s).toBeGreaterThanOrEqual(0));
  }
});
