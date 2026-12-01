import { expect, test } from 'vitest';
import { exportFileName, shiftToCsv } from './csv';
import type { Shift } from '../domain/types';

const shift: Shift = {
  id: 's1', date: '2026-11-28', defaultStart: '22:00', defaultEnd: '06:00', totalCents: 18650,
  createdAt: '2026-11-28T23:00:00.000Z', updatedAt: '2026-11-28T23:00:00.000Z',
  entries: [
    { personId: 'a', name: 'Anna', positionId: 'p1', positionName: 'Boiler 1', start: '22:00', end: '06:00' },
    { personId: 'b', name: 'Ben', positionId: 'p2', positionName: 'Mainfloor 2', start: '22:00', end: '04:00' },
    { personId: 'c', name: 'Carla', positionId: 'p3', positionName: 'Mainfloor 1', start: '22:00', end: '05:30' },
    { personId: 'e', name: 'Elif', positionId: null, positionName: null, start: '00:00', end: '04:00' },
  ],
};
const one = (name: string) => [{ personId: 'x', name, positionId: null, positionName: null, start: '22:00', end: '23:00' }];

test('starts with a BOM and the German header', () => {
  const csv = shiftToCsv(shift);
  expect(csv.startsWith('﻿')).toBe(true);
  expect(csv.slice(1).split('\r\n')[0]).toBe('Datum;Name;Position;Beginn;Ende;Stunden;Trinkgeld (EUR)');
});

test('writes one row per person with decimal commas and a sum row', () => {
  const lines = shiftToCsv(shift).slice(1).split('\r\n');
  expect(lines[1]).toBe('28.11.2026;Anna;Boiler 1;22:00;06:00;8;58,51');
  expect(lines[3]).toBe('28.11.2026;Carla;Mainfloor 1;22:00;05:30;7,5;54,85');
  expect(lines[4]).toBe('28.11.2026;Elif;;00:00;04:00;4;29,26');
  expect(lines[lines.length - 1]).toBe('Summe;;;;;25,5;186,50');
});

test('quotes names containing separators or quotes', () => {
  const tricky = { ...shift, entries: one('Max "Mo"; Jr') };
  expect(shiftToCsv(tricky).split('\r\n')[1]).toBe('28.11.2026;"Max ""Mo""; Jr";;22:00;23:00;1;186,50');
});

test('large totals are written without thousands separators', () => {
  const big = { ...shift, totalCents: 123450, entries: one('Anna') };
  expect(shiftToCsv(big).split('\r\n')[1]).toBe('28.11.2026;Anna;;22:00;23:00;1;1234,50');
});

test('builds the file name from the shift date', () => {
  expect(exportFileName(shift, 'csv')).toBe('trinkgeld-2026-11-28.csv');
  expect(exportFileName(shift, 'pdf')).toBe('trinkgeld-2026-11-28.pdf');
});
