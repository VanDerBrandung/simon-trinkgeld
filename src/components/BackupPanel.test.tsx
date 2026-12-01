// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/preact';
import { BackupPanel } from './BackupPanel';
import { createBackup } from '../domain/backup';
import type { AppData } from '../domain/types';

const local: AppData = { version: 2, team: [{ id: 'p1', name: 'Luis' }], positions: [], shifts: [] };
const incoming: AppData = { version: 2, team: [{ id: 'p1', name: 'Luis' }, { id: 'p2', name: 'Simon' }], positions: [{ id: 'q1', name: 'Boiler 1' }], shifts: [] };

beforeEach(() => localStorage.clear());
afterEach(cleanup);

function pick(input: HTMLInputElement, text: string) {
  const file = new File([text], 'backup.json', { type: 'application/json' });
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  fireEvent.change(input);
}

test('shows what an import would add and merges only after confirming', async () => {
  const update = vi.fn();
  const { getByLabelText, findByText, getByRole } = render(<BackupPanel data={local} update={update} />);
  pick(getByLabelText('Backup-Datei auswählen') as HTMLInputElement, createBackup(incoming, new Date()));
  await findByText(/1 neue Person/);
  expect(update).not.toHaveBeenCalled();
  fireEvent.click(getByRole('button', { name: 'Importieren' }));
  expect(update).toHaveBeenCalledTimes(1);
  const merged = update.mock.calls[0][0](local) as AppData;
  expect(merged.team.map((p) => p.id)).toEqual(['p1', 'p2']);
  expect(merged.positions.map((p) => p.id)).toEqual(['q1']);
});

test('rejects a file that is not a backup and changes nothing', async () => {
  const update = vi.fn();
  const { getByLabelText, findByRole } = render(<BackupPanel data={local} update={update} />);
  pick(getByLabelText('Backup-Datei auswählen') as HTMLInputElement, 'Datum;Name;Position');
  const alert = await findByRole('alert');
  expect(alert.textContent).toMatch(/kein Schichtbuch-Backup/);
  expect(update).not.toHaveBeenCalled();
});

test('shows when the last backup was made', async () => {
  localStorage.setItem('trinkgeld:lastBackupAt', new Date(Date.now() - 3 * 86400000).toISOString());
  const { getByText } = render(<BackupPanel data={local} update={vi.fn()} />);
  await waitFor(() => getByText(/vor 3 Tagen/));
});
