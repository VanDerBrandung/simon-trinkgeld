import { useState } from 'preact/hooks';
import type { AppData } from '../domain/types';
import { addPerson, addPosition, moveTeamMember, movePosition, removePerson, removePosition } from '../domain/actions';
import type { Update } from '../storage/useAppData';
import { PlusIcon } from '../components/Icons';
import { Segmented } from '../components/Segmented';
import { SortableList } from '../components/SortableList';
import { BackupPanel } from '../components/BackupPanel';

type Mode = 'people' | 'positions' | 'data';

export function Team({ data, update, initialMode = 'people' }: { data: AppData; update: Update; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [draft, setDraft] = useState('');
  const people = mode === 'people';

  const add = (e: Event) => {
    e.preventDefault();
    if (!draft.trim()) return;
    update((d) => (people ? addPerson(d, draft) : addPosition(d, draft)));
    setDraft('');
  };

  return (
    <>
      <header class="header">
        <div>
          <span class="eyebrow">Team &amp; Positionen</span>
          <h1>Einstellungen</h1>
        </div>
      </header>
      <div class="scroll">
        <Segmented<Mode>
          label="Liste wählen"
          value={mode}
          onChange={(m) => { setMode(m); setDraft(''); }}
          options={[{ value: 'people', label: 'Personen' }, { value: 'positions', label: 'Positionen' }, { value: 'data', label: 'Daten' }]}
        />
        {mode === 'data' ? <BackupPanel data={data} update={update} /> : (
        <>
        <form class="add-row" onSubmit={add}>
          <label for="new-name" class="visually-hidden">{people ? 'Neue Person' : 'Neue Position'}</label>
          <input id="new-name" class="input" type="text" placeholder={people ? 'Name hinzufügen' : 'Position hinzufügen'} autoComplete="off" value={draft} onInput={(e) => setDraft(e.currentTarget.value)} />
          <button type="submit" class="round-button square" aria-label={people ? 'Person hinzufügen' : 'Position hinzufügen'} disabled={!draft.trim()}><PlusIcon /></button>
        </form>
        <div class="field">
          <span class="section-label">Reihenfolge · zum Sortieren ziehen</span>
          {people ? (
            data.team.length === 0 ? (
              <p class="empty muted">Noch niemand im Team. Füge oben die Namen hinzu.</p>
            ) : (
              <SortableList
                key="people"
                items={data.team}
                onMove={(from, to) => update((d) => moveTeamMember(d, from, to))}
                onRemove={(p) => update((d) => removePerson(d, p.id))}
                removeLabel={(p) => `${p.name} entfernen`}
                confirmText={(p) => `${p.name} aus dem Team entfernen? Bestehende Schichten bleiben unverändert.`}
              />
            )
          ) : data.positions.length === 0 ? (
            <p class="empty muted">Noch keine Positionen. Füge oben welche hinzu.</p>
          ) : (
            <SortableList
              key="positions"
              items={data.positions}
              onMove={(from, to) => update((d) => movePosition(d, from, to))}
              onRemove={(p) => update((d) => removePosition(d, p.id))}
              removeLabel={(p) => `${p.name} entfernen`}
              confirmText={(p) => `Position ${p.name} entfernen? Bestehende Schichten bleiben unverändert.`}
            />
          )}
          <p class="hint">
            {people
              ? 'In dieser Reihenfolge erscheinen alle bei einer neuen Schicht. Alte Schichten bleiben unverändert.'
              : 'Positionen sind optional – z. B. Auffüller arbeiten ohne Position.'}
          </p>
        </div>
        </>
        )}
      </div>
    </>
  );
}
