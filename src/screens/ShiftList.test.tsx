// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/preact';
import { ShiftList } from './ShiftList';
import type { AppData } from '../domain/types';

const withShift: AppData = {
  version: 2, team: [], positions: [],
  shifts: [{ id: 's1', date: '2026-11-28', defaultStart: '22:00', defaultEnd: '06:00', totalCents: 0, entries: [], createdAt: '2026-11-28T23:00:00.000Z', updatedAt: '2026-11-28T23:00:00.000Z' }],
};

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const renderList = (d: AppData) => render(<ShiftList data={d} update={vi.fn()} onNew={vi.fn()} onOpen={vi.fn()} onBackup={vi.fn()} />);

test('reminds to back up when there are shifts and no backup yet', () => {
  expect(renderList(withShift).getByRole('button', { name: /Jetzt sichern/ })).toBeTruthy();
});

test('does not remind right after a backup', () => {
  localStorage.setItem('trinkgeld:lastBackupAt', new Date().toISOString());
  expect(renderList(withShift).queryByRole('button', { name: /Jetzt sichern/ })).toBeNull();
});

test('does not remind when there is nothing to lose', () => {
  expect(renderList({ ...withShift, shifts: [] }).queryByRole('button', { name: /Jetzt sichern/ })).toBeNull();
});
