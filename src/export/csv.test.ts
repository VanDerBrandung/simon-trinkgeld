import { expect, test } from 'vitest';
import { exportFileName, shiftToCsv } from './csv';
import type { Shift } from '../domain/types';

const shift: Shift = {
  id: 's1', date: '2026-11-28', totalCents: 18650,
  createdAt: '2026-11-28T23:00:00.000Z', updatedAt: '2026-11-28T23:00:00.000Z',
  entries: [
    { personId: 'a', name: 'Anna', hours: 8 },
    { personId: 'b', name: 'Ben', hours: 6 },
    { personId: 'c', name: 'Carla', hours: 7.5 },
    { personId: 'e', name: 'Elif', hours: 4 },
  ],
};

test('starts with a BOM and the German header', () => {
  const csv = shiftToCsv(shift);
  expect(csv.startsWith('﻿')).toBe(true);
  expect(csv.slice(1).split('\r\n')[0]).toBe('Datum;Name;Stunden;Trinkgeld (EUR)');
});

test('writes one row per person with decimal commas and a sum row', () => {
  const lines = shiftToCsv(shift).slice(1).split('\r\n');
  expect(lines[1]).toBe('28.11.2026;Anna;8;58,51');
  expect(lines[3]).toBe('28.11.2026;Carla;7,5;54,85');
  expect(lines[4]).toBe('28.11.2026;Elif;4;29,26');
  expect(lines[lines.length - 1]).toBe('Summe;;25,5;186,50');
});

test('quotes names containing separators or quotes', () => {
  const tricky = { ...shift, entries: [{ personId: 'x', name: 'Max "Mo"; Jr', hours: 1 }] };
  expect(shiftToCsv(tricky).split('\r\n')[1]).toBe('28.11.2026;"Max ""Mo""; Jr";1;186,50');
});

test('large totals are written without thousands separators', () => {
  const big = { ...shift, totalCents: 123450, entries: [{ personId: 'a', name: 'Anna', hours: 1 }] };
  expect(shiftToCsv(big).split('\r\n')[1]).toBe('28.11.2026;Anna;1;1234,50');
});

test('builds the file name from the shift date', () => {
  expect(exportFileName(shift, 'csv')).toBe('trinkgeld-2026-11-28.csv');
  expect(exportFileName(shift, 'pdf')).toBe('trinkgeld-2026-11-28.pdf');
});
