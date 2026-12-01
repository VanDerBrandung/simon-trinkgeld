// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/preact';
import { Segmented } from './Segmented';

afterEach(cleanup);

const options = [
  { value: 'people' as const, label: 'Personen' },
  { value: 'positions' as const, label: 'Positionen' },
];

test('renders one button per option and marks the active one', () => {
  const { getAllByRole } = render(<Segmented options={options} value="people" onChange={() => {}} label="Liste" />);
  const buttons = getAllByRole('button');
  expect(buttons).toHaveLength(2);
  expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
  expect(buttons[1].getAttribute('aria-pressed')).toBe('false');
});

test('calls onChange with the clicked value', () => {
  const onChange = vi.fn();
  const { getByText } = render(<Segmented options={options} value="people" onChange={onChange} label="Liste" />);
  fireEvent.click(getByText('Positionen'));
  expect(onChange).toHaveBeenCalledWith('positions');
});
