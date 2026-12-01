import { useEffect, useRef } from 'preact/hooks';
import Sortable from 'sortablejs';
import { HandleIcon, TrashIcon } from './Icons';

export function SortableList<T extends { id: string; name: string }>({
  items,
  onMove,
  onRemove,
  removeLabel,
  confirmText,
}: {
  items: T[];
  onMove: (from: number, to: number) => void;
  onRemove: (item: T) => void;
  removeLabel: (item: T) => string;
  confirmText: (item: T) => string;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const moveRef = useRef(onMove);
  moveRef.current = onMove;
  const hasItems = items.length > 0;

  useEffect(() => {
    if (!listRef.current) return;
    const sortable = Sortable.create(listRef.current, {
      handle: '.drag-handle',
      animation: 150,
      ghostClass: 'drag-ghost',
      onEnd: ({ from, item, oldIndex, newIndex }) => {
        if (oldIndex === undefined || newIndex === undefined || oldIndex === newIndex) return;
        // Undo Sortable's DOM move and let Preact re-render from state.
        from.removeChild(item);
        from.insertBefore(item, from.children[oldIndex] ?? null);
        moveRef.current(oldIndex, newIndex);
      },
    });
    return () => sortable.destroy();
  }, [hasItems]);

  return (
    <ul class="group" ref={listRef}>
      {items.map((p) => (
        <li key={p.id} class="team-row">
          <span class="drag-handle" aria-hidden="true"><HandleIcon /></span>
          <span class="name">{p.name}</span>
          <button
            type="button"
            class="icon-button"
            aria-label={removeLabel(p)}
            onClick={() => {
              if (confirm(confirmText(p))) onRemove(p);
            }}
          >
            <TrashIcon />
          </button>
        </li>
      ))}
    </ul>
  );
}
