const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const hoursFmt = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export function formatEuro(cents: number): string {
  return euro.format(cents / 100);
}

export function formatHours(hours: number): string {
  return hoursFmt.format(hours);
}

/** "2026-11-28" → "Sa, 28.11.2026" (computed from the parts, no timezone shift). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday}, ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}
