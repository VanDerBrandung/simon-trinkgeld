// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/preact';
import { TabBar } from './TabBar';

afterEach(cleanup);

test('shows Schichten, Auswertung and Einstellungen as tabs', () => {
  const { getAllByRole } = render(<TabBar active="shifts" onSelect={() => {}} />);
  expect(getAllByRole('button').map((b) => b.textContent?.trim())).toEqual(['Schichten', 'Auswertung', 'Einstellungen']);
});

test('selecting Einstellungen opens the team/positions tab', () => {
  const onSelect = vi.fn();
  const { getByRole } = render(<TabBar active="shifts" onSelect={onSelect} />);
  fireEvent.click(getByRole('button', { name: 'Einstellungen' }));
  expect(onSelect).toHaveBeenCalledWith('team');
});
