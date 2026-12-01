import { entryMinutes, shiftShares } from '../domain/shift';
import { formatMinutesAsHours } from '../domain/time';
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
  const shares = shiftShares(shift);
  const totalMinutes = shift.entries.reduce((a, e) => a + entryMinutes(e), 0);
  const lines = [
    'Datum;Name;Position;Beginn;Ende;Stunden;Trinkgeld (EUR)',
    ...shift.entries.map((e, i) =>
      [
        date,
        cell(e.name),
        cell(e.positionName ?? ''),
        e.start,
        e.end,
        formatMinutesAsHours(entryMinutes(e)),
        num(shares[i] / 100, 2),
      ].join(';'),
    ),
    ['Summe', '', '', '', '', formatMinutesAsHours(totalMinutes), num(shares.reduce((a, b) => a + b, 0) / 100, 2)].join(';'),
  ];
  return '﻿' + lines.join('\r\n');
}
