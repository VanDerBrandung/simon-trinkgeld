// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/preact';

vi.mock('../export/pdf', () => ({ shiftToPdf: vi.fn(), preloadPdfLibs: vi.fn().mockResolvedValue(undefined) }));
import { preloadPdfLibs } from '../export/pdf';
import { ExportSheet } from './ExportSheet';

afterEach(cleanup);

test('starts loading the PDF library as soon as the sheet opens', () => {
  render(<ExportSheet shift={{ id: 's', date: '2026-11-28', defaultStart: '22:00', defaultEnd: '06:00', totalCents: 0, entries: [], createdAt: '', updatedAt: '' }} onClose={() => {}} />);
  expect(preloadPdfLibs).toHaveBeenCalledTimes(1);
});
