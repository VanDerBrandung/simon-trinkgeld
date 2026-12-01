/**
 * Splits `totalCents` proportionally to `hours` using the largest-remainder method,
 * so the shares always add up to the total. Ties go to the earlier entry.
 */
export function allocate(totalCents: number, hours: number[]): number[] {
  const totalHours = hours.reduce((a, b) => a + b, 0);
  if (totalHours <= 0) return hours.map(() => 0);

  const raw = hours.map((h) => (totalCents * h) / totalHours);
  const shares = raw.map((r) => Math.floor(r));
  let rest = totalCents - shares.reduce((a, b) => a + b, 0);

  const order = raw
    .map((r, i) => ({ i, fraction: r - shares[i] }))
    .sort((a, b) => b.fraction - a.fraction || a.i - b.i);
  for (const { i } of order) {
    if (rest <= 0) break;
    shares[i] += 1;
    rest -= 1;
  }
  return shares;
}
