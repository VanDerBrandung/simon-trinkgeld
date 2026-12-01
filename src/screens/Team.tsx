import { useEffect, useRef, useState } from 'preact/hooks';
import Sortable from 'sortablejs';
import type { AppData } from '../domain/types';
import { addPerson, moveTeamMember, removePerson } from '../domain/actions';
import type { Update } from '../storage/useAppData';
import { HandleIcon, PlusIcon, TrashIcon } from '../components/Icons';

export function Team({ data, update }: { data: AppData; update: Update }) {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLUListElement>(null);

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
        update((d) => moveTeamMember(d, oldIndex, newIndex));
      },
    });
    return () => sortable.destroy();
  }, [update, data.team.length > 0]);

  const add = (e: Event) => {
    e.preventDefault();
    if (!draft.trim()) return;
    update((d) => addPerson(d, draft));
    setDraft('');
  };

  return (
    <>
      <header class="header">
        <div>
          <span class="eyebrow">Stammliste</span>
          <h1>Team</h1>
        </div>
      </header>
      <div class="scroll">
        <form class="add-row" onSubmit={add}>
          <label for="new-name" class="visually-hidden">Neue Person</label>
          <input id="new-name" class="input" type="text" placeholder="Name hinzufügen" autoComplete="off" value={draft} onInput={(e) => setDraft(e.currentTarget.value)} />
          <button type="submit" class="round-button square" aria-label="Person hinzufügen" disabled={!draft.trim()}><PlusIcon /></button>
        </form>
        <div class="field">
          <span class="section-label">Reihenfolge · zum Sortieren ziehen</span>
          {data.team.length === 0 ? (
            <p class="empty muted">Noch niemand im Team. Füge oben die Namen hinzu.</p>
          ) : (
            <ul class="group" ref={listRef}>
              {data.team.map((p) => (
                <li key={p.id} class="team-row">
                  <span class="drag-handle" aria-hidden="true"><HandleIcon /></span>
                  <span class="name">{p.name}</span>
                  <button
                    type="button"
                    class="icon-button"
                    aria-label={`${p.name} entfernen`}
                    onClick={() => {
                      if (confirm(`${p.name} aus dem Team entfernen? Bestehende Schichten bleiben unverändert.`)) update((d) => removePerson(d, p.id));
                    }}
                  >
                    <TrashIcon />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p class="hint">In dieser Reihenfolge erscheinen alle bei einer neuen Schicht. Alte Schichten bleiben unverändert.</p>
        </div>
      </div>
    </>
  );
}
