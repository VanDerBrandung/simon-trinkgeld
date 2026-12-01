/** Parses a user-typed decimal ("7,5", "7.5", "1.234,50", "186,50 €"). Returns null for empty, invalid or negative input. */
export function parseDecimal(input: string): number | null {
  let s = input.replace(/\s| |€/g, '');
  if (s === '') return null;
  if (s.includes('.') && s.includes(',')) s = s.replace(/\./g, '');
  s = s.replace(',', '.');
  if (!/^\d*\.?\d*$/.test(s) || s === '.') return null;
  const value = Number(s);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

/** Parses a euro amount into integer cents. */
export function parseEuroToCents(input: string): number | null {
  const value = parseDecimal(input);
  return value === null ? null : Math.round(value * 100);
}
