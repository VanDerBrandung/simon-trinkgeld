import { useRef } from 'preact/hooks';
import type { AppData } from '../domain/types';
import { moveShiftPerson, setAttendance, setShiftDate, setShiftDefaults, shiftPeople } from '../domain/actions';
import type { Update } from '../storage/useAppData';
import { BackIcon, CheckIcon, HandleIcon } from '../components/Icons';
import { useSortable } from '../components/useSortable';
import { TimeField } from '../components/TimeField';

type Props = { data: AppData; update: Update; shiftId: string; onBack: () => void; onNext: () => void; onTeam: () => void };

export function Attendance({ data, update, shiftId, onBack, onNext, onTeam }: Props) {
  const listRef = useRef<HTMLUListElement>(null);
  const shift = data.shifts.find((s) => s.id === shiftId);
  // Shift order (defaults to the team order); people who left the team but worked the shift stay visible.
  const rows = shift ? shiftPeople(data, shift) : [];
  useSortable(listRef, (from, to) => update((d) => moveShiftPerson(d, shiftId, from, to)), { active: rows.length > 1 });
  if (!shift) return null;
  const selected = new Set(shift.entries.map((e) => e.personId));

  const toggle = (id: string) => {
    const next = selected.has(id) ? [...selected].filter((x) => x !== id) : [...selected, id];
    update((d) => setAttendance(d, shiftId, next));
  };

  return (
    <>
      <div class="nav-bar">
        <button type="button" class="link back" onClick={onBack}><BackIcon />Schichten</button>
      </div>
      <header class="header compact"><h1>Wer arbeitet?</h1></header>
      <div class="scroll">
        <div class="field">
          <label for="shift-date" class="section-label">Datum</label>
          <input
            id="shift-date"
            type="date"
            class="input"
            value={shift.date}
            onChange={(e) => {
              const v = e.currentTarget.value;
              if (/^\d{4}-\d{2}-\d{2}$/.test(v)) update((d) => setShiftDate(d, shiftId, v));
              else e.currentTarget.value = shift.date;
            }}
          />
        </div>
        <div class="time-pair">
          <div class="field">
            <label for="default-start" class="section-label">Standard-Beginn</label>
            <TimeField
              id="default-start"
              class="input"
              aria-label="Standard-Beginn"
              value={shift.defaultStart}
              onCommit={(v) => update((d) => {
                const cur = d.shifts.find((x) => x.id === shiftId);
                return cur ? setShiftDefaults(d, shiftId, v, cur.defaultEnd) : d;
              })}
            />
          </div>
          <div class="field">
            <label for="default-end" class="section-label">Standard-Ende</label>
            <TimeField
              id="default-end"
              class="input"
              aria-label="Standard-Ende"
              value={shift.defaultEnd}
              onCommit={(v) => update((d) => {
                const cur = d.shifts.find((x) => x.id === shiftId);
                return cur ? setShiftDefaults(d, shiftId, cur.defaultStart, v) : d;
              })}
            />
          </div>
        </div>
        <div class="field">
          <div class="section-label row">
            <span>Mitarbeiter</span>
            <span>{selected.size} von {rows.length} ausgewählt</span>
          </div>
          {rows.length === 0 ? (
            <div class="empty">
              <p class="muted">Noch niemand im Team.</p>
              <button type="button" class="secondary-button" onClick={onTeam}>Zu den Einstellungen</button>
            </div>
          ) : (
            <ul class="group" ref={listRef}>
              {rows.map((p) => {
                const on = selected.has(p.id);
                return (
                  <li key={p.id} class="check-item">
                    <button type="button" class="check-row" aria-pressed={on} onClick={() => toggle(p.id)}>
                      <span class={`check${on ? ' on' : ''}`}>{on && <CheckIcon />}</span>
                      <span>{p.name}</span>
                    </button>
                    {rows.length > 1 && <span class="drag-handle" aria-hidden="true"><HandleIcon /></span>}
                  </li>
                );
              })}
            </ul>
          )}
          {rows.length > 1 && (
            <p class="hint">Zum Sortieren am Griff ziehen. Die Reihenfolge gilt nur für diese Schicht – die Standard-Reihenfolge legst du unter Einstellungen fest.</p>
          )}
        </div>
      </div>
      <div class="footer">
        <button type="button" class="primary-button" disabled={selected.size === 0} onClick={onNext}>Weiter zu Stunden</button>
      </div>
    </>
  );
}
