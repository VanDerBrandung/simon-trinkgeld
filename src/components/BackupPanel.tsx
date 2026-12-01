import { useState } from 'preact/hooks';
import type { AppData } from '../domain/types';
import { daysSince, mergeBackup, parseBackup, type MergeSummary } from '../domain/backup';
import type { Update } from '../storage/useAppData';
import { getLastBackup } from '../storage/backupMeta';
import { saveBackup } from '../export/backupFile';
import { ShareIcon } from './Icons';

type Pending = { incoming: AppData; summary: MergeSummary };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function lastBackupLabel(iso: string | null, now = new Date()): string {
  if (!iso) return 'Noch kein Backup erstellt.';
  const days = daysSince(iso, now);
  if (days <= 0) return 'Letztes Backup: heute';
  if (days === 1) return 'Letztes Backup: gestern';
  return `Letztes Backup: vor ${days} Tagen`;
}

export function BackupPanel({ data, update }: { data: AppData; update: Update }) {
  const [last, setLast] = useState(() => getLastBackup());
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  async function backup() {
    setBusy(true);
    setMessage(null);
    try {
      if (await saveBackup(data)) setLast(getLastBackup());
    } catch (err) {
      setMessage({ kind: 'error', text: `Backup fehlgeschlagen: ${(err as Error).message}` });
    } finally {
      setBusy(false);
    }
  }

  async function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    setPending(null);
    setMessage(null);
    if (!file) return;
    const result = parseBackup(await file.text());
    input.value = '';
    if (!result.ok) {
      setMessage({ kind: 'error', text: result.error });
      return;
    }
    setPending({ incoming: result.data, summary: mergeBackup(data, result.data).summary });
  }

  function confirmImport() {
    if (!pending) return;
    const incoming = pending.incoming;
    update((d) => mergeBackup(d, incoming).data);
    setPending(null);
    setMessage({ kind: 'info', text: 'Backup importiert.' });
  }

  const s = pending?.summary;
  const nothingNew = s && s.people.added + s.positions.added + s.shifts.added + s.shifts.updated === 0;

  return (
    <div class="backup-panel">
      <div class="field">
        <span class="section-label">Sichern</span>
        <button type="button" class="primary-button" disabled={busy} onClick={backup}><ShareIcon />{busy ? 'Wird erstellt …' : 'Backup sichern'}</button>
        <p class="backup-last">{lastBackupLabel(last)}</p>
        <p class="hint">Die Datei enthält Team, Positionen und alle Schichten – z. B. in iCloud Drive oder per Mail ablegen.</p>
      </div>
      <div class="field">
        <span class="section-label">Wiederherstellen</span>
        <label class="secondary-button wide file-button">
          Backup importieren
          <input type="file" accept="application/json,.json" aria-label="Backup-Datei auswählen" class="visually-hidden" onChange={onFile} />
        </label>
        <p class="hint">Vorhandene Daten bleiben erhalten. Zugeordnet wird über interne Kennungen, es entstehen keine Doppelten.</p>
      </div>
      {s && (
        <div class="import-preview" role="dialog" aria-labelledby="import-title">
          <h2 id="import-title">Backup importieren?</h2>
          {nothingNew ? (
            <p>Alles aus diesem Backup ist bereits vorhanden.</p>
          ) : (
            <ul>
              <li>{plural(s.people.added, 'neue Person', 'neue Personen')}</li>
              <li>{plural(s.positions.added, 'neue Position', 'neue Positionen')}</li>
              <li>{plural(s.shifts.added, 'neue Schicht', 'neue Schichten')}</li>
              <li>{plural(s.shifts.updated, 'Schicht wird aktualisiert', 'Schichten werden aktualisiert')}</li>
            </ul>
          )}
          <div class="import-actions">
            <button type="button" class="secondary-button" onClick={() => setPending(null)}>Abbrechen</button>
            <button type="button" class="primary-button" disabled={nothingNew} onClick={confirmImport}>Importieren</button>
          </div>
        </div>
      )}
      {message && <p class={message.kind === 'error' ? 'form-error' : 'form-info'} role={message.kind === 'error' ? 'alert' : 'status'}>{message.text}</p>}
    </div>
  );
}
