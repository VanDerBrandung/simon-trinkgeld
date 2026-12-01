// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { useState } from 'preact/hooks';
import { cleanup, fireEvent, render } from '@testing-library/preact';
import { NumberField } from './NumberField';
import { formatHours } from '../domain/format';
import { parseDecimal } from '../domain/parse';

afterEach(cleanup);

function setup(value = 8) {
  const onCommit = vi.fn();
  const utils = render(
    <NumberField value={value} format={formatHours} parse={parseDecimal} onCommit={onCommit} aria-label="Stunden" />,
  );
  const input = utils.getByLabelText('Stunden') as HTMLInputElement;
  return { input, onCommit };
}

test('keeps an intermediate value while typing and commits the parsed number', () => {
  const { input, onCommit } = setup();
  fireEvent.input(input, { target: { value: '7,' } });
  expect(input.value).toBe('7,');
  expect(onCommit).toHaveBeenLastCalledWith(7);
});

function Controlled() {
  const [v, setV] = useState(8);
  return <NumberField value={v} format={formatHours} parse={parseDecimal} onCommit={setV} aria-label="Stunden" />;
}

test('shows the formatted committed value after blur', () => {
  const input = render(<Controlled />).getByLabelText('Stunden') as HTMLInputElement;
  fireEvent.input(input, { target: { value: '7,50' } });
  fireEvent.blur(input);
  expect(input.value).toBe('7,5');
});

test('does not commit invalid input and marks the field invalid', () => {
  const { input, onCommit } = setup();
  fireEvent.input(input, { target: { value: 'abc' } });
  expect(onCommit).not.toHaveBeenCalled();
  expect(input.getAttribute('aria-invalid')).toBe('true');
});

test('reflects external value changes when not editing', () => {
  const onCommit = vi.fn();
  const { rerender, getByLabelText } = render(
    <NumberField value={8} format={formatHours} parse={parseDecimal} onCommit={onCommit} aria-label="Stunden" />,
  );
  rerender(<NumberField value={8.5} format={formatHours} parse={parseDecimal} onCommit={onCommit} aria-label="Stunden" />);
  expect((getByLabelText('Stunden') as HTMLInputElement).value).toBe('8,5');
});
