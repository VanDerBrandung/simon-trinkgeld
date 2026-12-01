import { expect, test } from 'vitest';
import { formatDate, formatEuro, formatHours, shiftDateFor } from './format';

test('formats cents as German euro amount', () => {
  expect(formatEuro(18650)).toBe('186,50 €');
});

test('formats hours with decimal comma', () => {
  expect(formatHours(7.5)).toBe('7,5');
  expect(formatHours(8)).toBe('8');
});

test('formats ISO date with German weekday without timezone shift', () => {
  expect(formatDate('2026-11-28')).toBe('Sa, 28.11.2026');
});

test.each([
  [[2026, 12, 1, 6, 0], '2026-11-30'],
  [[2026, 12, 1, 12, 0], '2026-12-01'],
  [[2026, 12, 1, 23, 30], '2026-12-01'],
  [[2027, 1, 1, 3, 0], '2026-12-31'],
  [[2028, 3, 1, 5, 0], '2028-02-29'],
])('shiftDateFor %j -> %s (before noon counts as the previous day)', ([y, m, d, h, min], expected) => {
  expect(shiftDateFor(new Date(y, m - 1, d, h, min))).toBe(expected);
});
