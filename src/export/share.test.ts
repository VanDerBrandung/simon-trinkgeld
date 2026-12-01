// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { shareOrDownload } from './share';

const blob = new Blob(['x'], { type: 'text/csv' });

afterEach(() => {
  vi.restoreAllMocks();
  Object.assign(navigator, { canShare: undefined, share: undefined });
});

test('uses the share sheet when files can be shared', async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { canShare: () => true, share });
  await expect(shareOrDownload(blob, 'trinkgeld-2026-11-28.csv')).resolves.toBe('shared');
  expect(share).toHaveBeenCalledTimes(1);
  const file = share.mock.calls[0][0].files[0] as File;
  expect(file.name).toBe('trinkgeld-2026-11-28.csv');
});

test('falls back to a download link without share support', async () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  await expect(shareOrDownload(blob, 'trinkgeld-2026-11-28.csv')).resolves.toBe('downloaded');
  expect(click).toHaveBeenCalledTimes(1);
  const anchor = click.mock.contexts[0] as HTMLAnchorElement;
  expect(anchor.download).toBe('trinkgeld-2026-11-28.csv');
});

test('reports a cancelled share sheet without throwing', async () => {
  const abort = Object.assign(new Error('cancelled'), { name: 'AbortError' });
  Object.assign(navigator, { canShare: () => true, share: vi.fn().mockRejectedValue(abort) });
  await expect(shareOrDownload(blob, 'a.csv')).resolves.toBe('cancelled');
});
