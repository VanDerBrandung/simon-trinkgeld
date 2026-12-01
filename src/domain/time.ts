const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** "HH:MM" -> minutes since 00:00, or null when empty/invalid. */
export function parseTime(s: string): number | null {
  const m = TIME_RE.exec(s);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Minutes worked; wraps past midnight. Invalid times and start == end give 0. */
export function durationMinutes(start: string, end: string): number {
  const a = parseTime(start);
  const b = parseTime(end);
  if (a === null || b === null) return 0;
  return (b - a + 1440) % 1440;
}

/** True when the entry has no usable duration ("Zeit prüfen"). */
export function needsCheck(start: string, end: string): boolean {
  return durationMinutes(start, end) === 0;
}

/** 465 -> "7,75", 480 -> "8". */
export function formatMinutesAsHours(min: number): string {
  const hours = Math.round((min / 60) * 100) / 100;
  return String(hours).replace('.', ',');
}
