import { expect, test } from 'vitest';
import { formatDate, formatEuro, formatHours } from './format';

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
