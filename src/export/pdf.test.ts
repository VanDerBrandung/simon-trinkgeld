import { expect, test } from 'vitest';
import { shiftToPdf } from './pdf';

test('produces a PDF document for a shift', async () => {
  const blob = await shiftToPdf({
    id: 's1', date: '2026-11-28', totalCents: 18650, createdAt: '', updatedAt: '',
    entries: [{ personId: 'a', name: 'Anna', hours: 8 }, { personId: 'b', name: 'Ben', hours: 6 }],
  });
  const head = new TextDecoder().decode(new Uint8Array(await blob.arrayBuffer()).slice(0, 5));
  expect(head).toBe('%PDF-');
  expect(blob.size).toBeGreaterThan(1000);
});
