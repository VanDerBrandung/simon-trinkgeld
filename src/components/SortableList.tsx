import { useRef } from 'preact/hooks';
import { HandleIcon, TrashIcon } from './Icons';
import { useSortable } from './useSortable';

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
  useSortable(listRef, onMove, { active: items.length > 0 });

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
