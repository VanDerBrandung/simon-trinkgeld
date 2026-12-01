import { expect, test } from 'vitest';
import { shiftToPdf } from './pdf';

test('produces a PDF document for a shift', async () => {
  const blob = await shiftToPdf({
    id: 's1', date: '2026-11-28', defaultStart: '22:00', defaultEnd: '06:00', totalCents: 18650, createdAt: '', updatedAt: '',
    entries: [
      { personId: 'a', name: 'Anna', positionId: 'p1', positionName: 'Boiler 1', start: '22:00', end: '06:00' },
      { personId: 'b', name: 'Ben', positionId: null, positionName: null, start: '22:00', end: '04:00' },
    ],
  });
  const head = new TextDecoder().decode(new Uint8Array(await blob.arrayBuffer()).slice(0, 5));
  expect(head).toBe('%PDF-');
  expect(blob.size).toBeGreaterThan(1000);
});
