// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/preact';
import { TimeField } from './TimeField';

afterEach(cleanup);

function setup(value = '22:00') {
  const onCommit = vi.fn();
  const utils = render(<TimeField value={value} onCommit={onCommit} aria-label="Beginn" />);
  const input = utils.getByLabelText('Beginn') as HTMLInputElement;
  return { input, onCommit };
}

test('renders a native time input with the value', () => {
  const { input } = setup();
  expect(input.type).toBe('time');
  expect(input.value).toBe('22:00');
});

test('commits a valid time', () => {
  const { input, onCommit } = setup();
  fireEvent.change(input, { target: { value: '05:30' } });
  expect(onCommit).toHaveBeenCalledWith('05:30');
});

test('a cleared input is not committed and reverts to the previous time', () => {
  const { input, onCommit } = setup();
  fireEvent.change(input, { target: { value: '' } });
  expect(onCommit).not.toHaveBeenCalled();
  expect(input.value).toBe('22:00');
});

test('reverts on blur when left empty', () => {
  const { input, onCommit } = setup('06:00');
  input.value = '';
  fireEvent.blur(input);
  expect(onCommit).not.toHaveBeenCalled();
  expect(input.value).toBe('06:00');
});
