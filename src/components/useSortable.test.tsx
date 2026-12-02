// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render } from '@testing-library/preact';
import { useRef } from 'preact/hooks';

const create = vi.fn((_el: HTMLElement, _opts: Record<string, unknown>) => ({ destroy: vi.fn() }));
vi.mock('sortablejs', () => ({ default: { create: (el: HTMLElement, opts: Record<string, unknown>) => create(el, opts) } }));
import { useSortable } from './useSortable';

afterEach(() => { cleanup(); create.mockClear(); });

function List({ onMove, draggable }: { onMove: (a: number, b: number) => void; draggable?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  useSortable(ref, onMove, { draggable });
  return <ul ref={ref}><li>a</li><li>b</li></ul>;
}

test('does not pass an undefined draggable option, so Sortable keeps its default', () => {
  render(<List onMove={() => {}} />);
  expect('draggable' in create.mock.calls[0][1]).toBe(false);
});

test('passes a draggable selector and reports moves by draggable index', () => {
  const onMove = vi.fn();
  render(<List onMove={onMove} draggable=".row" />);
  const opts = create.mock.calls[0][1] as { draggable: string; onEnd: (e: unknown) => void };
  expect(opts.draggable).toBe('.row');
  const ul = create.mock.calls[0][0];
  opts.onEnd({ from: ul, item: ul.children[1], oldIndex: 1, newIndex: 0, oldDraggableIndex: 1, newDraggableIndex: 0 });
  expect(onMove).toHaveBeenCalledWith(1, 0);
});
