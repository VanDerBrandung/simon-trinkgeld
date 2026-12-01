import { useState } from 'preact/hooks';
import type { AppData } from '../domain/types';
import { deleteShift, sortedShifts } from '../domain/actions';
import { formatDate, formatEuro } from '../domain/format';
import { shiftMinutes } from '../domain/shift';
import { formatMinutesAsHours } from '../domain/time';
import type { Update } from '../storage/useAppData';
import { backupDue, daysSince } from '../domain/backup';
import { getLastBackup } from '../storage/backupMeta';
import { ChevronIcon, PlusIcon, TrashIcon } from '../components/Icons';

type Props = { data: AppData; update: Update; onNew: () => void; onOpen: (shiftId: string) => void; onBackup: () => void };

export function ShiftList({ data, update, onNew, onOpen, onBackup }: Props) {
  const [editing, setEditing] = useState(false);
  const shifts = sortedShifts(data);
  const lastBackup = getLastBackup();
  const due = backupDue(lastBackup, new Date(), shifts.length > 0);

  return (
    <>
      <header class="header">
        <div>
          <span class="eyebrow">Schichtbuch</span>
          <h1>Schichten</h1>
        </div>
        <div class="header-actions">
          {shifts.length > 0 && (
            <button type="button" class="link" onClick={() => setEditing(!editing)}>{editing ? 'Fertig' : 'Bearbeiten'}</button>
          )}
          <button type="button" class="round-button" aria-label="Neue Schicht" onClick={onNew}><PlusIcon /></button>
        </div>
      </header>
      <div class="scroll">
        {due && (
          <button type="button" class="backup-banner" onClick={onBackup}>
            <span>{lastBackup ? `Letztes Backup vor ${daysSince(lastBackup, new Date())} Tagen` : 'Noch kein Backup'}</span>
            <strong>Jetzt sichern</strong>
          </button>
        )}
        {shifts.length === 0 && (
          <div class="empty">
            <p>Noch keine Schichten.</p>
            <p class="muted">{data.team.length === 0 ? 'Leg zuerst unter „Einstellungen“ die Mitarbeiter an.' : 'Tippe auf +, um eine Schicht anzulegen.'}</p>
          </div>
        )}
        <ul class="card-list">
          {shifts.map((s) => {
            const minutes = shiftMinutes(s);
            return (
              <li key={s.id} class="shift-row">
                <button type="button" class="shift-card" onClick={() => onOpen(s.id)}>
                  <span class="shift-main">
                    <strong>{formatDate(s.date)}</strong>
                    <small>{s.entries.length} {s.entries.length === 1 ? 'Person' : 'Personen'} · {formatMinutesAsHours(minutes)} Std.</small>
                  </span>
                  <span class="amount">{formatEuro(s.totalCents)}</span>
                  <ChevronIcon />
                </button>
                {editing && (
                  <button
                    type="button"
                    class="icon-button danger"
                    aria-label={`Schicht vom ${formatDate(s.date)} löschen`}
                    onClick={() => {
                      if (confirm(`Schicht vom ${formatDate(s.date)} löschen?`)) update((d) => deleteShift(d, s.id));
                    }}
                  >
                    <TrashIcon />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
