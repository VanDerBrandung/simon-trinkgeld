import { useEffect, useRef } from 'preact/hooks';
import type { RefObject } from 'preact';
import Sortable from 'sortablejs';

/**
 * Drag-to-sort on a list element via its `.drag-handle`s. Sortable's DOM move is
 * undone right away so Preact re-renders from state; `onMove` gets the indices
 * among the draggable items.
 */
export function useSortable(
  listRef: RefObject<HTMLElement | null>,
  onMove: (from: number, to: number) => void,
  { draggable, active = true }: { draggable?: string; active?: boolean } = {},
) {
  const moveRef = useRef(onMove);
  moveRef.current = onMove;

  useEffect(() => {
    if (!active || !listRef.current) return;
    const sortable = Sortable.create(listRef.current, {
      handle: '.drag-handle',
      // Sortable only fills in its defaults for keys that are absent, so don't pass `draggable: undefined`.
      ...(draggable ? { draggable } : {}),
      animation: 150,
      // Mouse/touch-driven dragging (as on iOS) instead of native HTML5 drag and drop.
      forceFallback: true,
      ghostClass: 'drag-ghost',
      onEnd: ({ from, item, oldIndex, newIndex, oldDraggableIndex, newDraggableIndex }) => {
        if (oldIndex === undefined || newIndex === undefined || oldIndex === newIndex) return;
        from.removeChild(item);
        from.insertBefore(item, from.children[oldIndex] ?? null);
        if (oldDraggableIndex !== undefined && newDraggableIndex !== undefined) moveRef.current(oldDraggableIndex, newDraggableIndex);
      },
    });
    return () => sortable.destroy();
  }, [active, draggable]);
}
