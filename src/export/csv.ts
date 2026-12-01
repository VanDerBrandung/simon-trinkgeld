import { allocate } from '../domain/allocate';
import type { Shift } from '../domain/types';

const num = (n: number, digits?: number) =>
  new Intl.NumberFormat('de-DE', {
    useGrouping: false,
    minimumFractionDigits: digits ?? 0,
    maximumFractionDigits: digits ?? 2,
  }).format(n);

const cell = (value: string) => (/[;"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export function exportFileName(shift: Shift, ext: 'csv' | 'pdf'): string {
  return `trinkgeld-${shift.date}.${ext}`;
}

/** CSV for German Excel: UTF-8 BOM, ";" separator, decimal comma, CRLF line endings. */
export function shiftToCsv(shift: Shift): string {
  const [y, m, d] = shift.date.split('-');
  const date = `${d}.${m}.${y}`;
  const shares = allocate(shift.totalCents, shift.entries.map((e) => e.hours));
  const totalHours = shift.entries.reduce((a, e) => a + e.hours, 0);
  const lines = [
    'Datum;Name;Stunden;Trinkgeld (EUR)',
    ...shift.entries.map((e, i) => [date, cell(e.name), num(e.hours), num(shares[i] / 100, 2)].join(';')),
    ['Summe', '', num(totalHours), num(shares.reduce((a, b) => a + b, 0) / 100, 2)].join(';'),
  ];
  return '﻿' + lines.join('\r\n');
}
