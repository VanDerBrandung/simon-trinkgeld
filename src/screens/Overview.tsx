import { useRef, useState } from 'preact/hooks';
import type { AppData, ShiftEntry } from '../domain/types';
import { moveShiftEntry, setEntryPosition, setEntryTimes, setTotal } from '../domain/actions';
import { entryMinutes, shiftMinutes, shiftShares } from '../domain/shift';
import { formatMinutesAsHours, needsCheck } from '../domain/time';
import { formatDate, formatEuro } from '../domain/format';
import { parseEuroToCents } from '../domain/parse';
import type { Update } from '../storage/useAppData';
import { NumberField } from '../components/NumberField';
import { TimeField } from '../components/TimeField';
import { ExportSheet } from '../components/ExportSheet';
import { BackIcon, ShareIcon, ChevronDownIcon, HandleIcon } from '../components/Icons';
import { useSortable } from '../components/useSortable';

type Props = { data: AppData; update: Update; shiftId: string; onPeople: () => void; onDone: () => void };

const formatTotal = (cents: number) => (cents / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });

/** Positions in configured order; a snapshot position that no longer exists stays selectable so the select never silently changes it. */
function positionOptions(data: AppData, e: ShiftEntry): { id: string; name: string }[] {
  const options = data.positions.map((p) => ({ id: p.id, name: p.name }));
  if (e.positionId !== null && !options.some((o) => o.id === e.positionId)) {
    options.push({ id: e.positionId, name: e.positionName ?? '' });
  }
  return options;
}

export function Overview({ data, update, shiftId, onPeople, onDone }: Props) {
  const [exporting, setExporting] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const shift = data.shifts.find((s) => s.id === shiftId);
  const canSort = (shift?.entries.length ?? 0) > 1;
  useSortable(listRef, (from, to) => update((d) => moveShiftEntry(d, shiftId, from, to)), { draggable: '.entry-row', active: canSort });
  if (!shift) return null;

  const shares = shiftShares(shift);
  const totalMinutes = shiftMinutes(shift);

  const updateTimes = (personId: string, which: 'start' | 'end', v: string) =>
    update((d) => {
      const cur = d.shifts.find((x) => x.id === shiftId)?.entries.find((x) => x.personId === personId);
      if (!cur) return d;
      return setEntryTimes(d, shiftId, personId, which === 'start' ? v : cur.start, which === 'end' ? v : cur.end);
    });

  return (
    <>
      <div class="nav-bar">
        <button type="button" class="link back" onClick={onPeople}><BackIcon />Personen</button>
        <button type="button" class="link strong" onClick={onDone}>Fertig</button>
      </div>
      <header class="header compact">
        <div>
          <span class="eyebrow">Schicht</span>
          <h1>{formatDate(shift.date)}</h1>
        </div>
      </header>
      <div class="scroll">
        <div class="total-card">
          <label for="tip-total">Gesamttrinkgeld</label>
          <div class="total-input">
            <NumberField
              id="tip-total"
              value={shift.totalCents}
              format={formatTotal}
              parse={parseEuroToCents}
              onCommit={(cents) => update((d) => setTotal(d, shiftId, cents))}
            />
            <span>€</span>
          </div>
          <small>
            {totalMinutes > 0
              ? `≈ ${formatEuro(Math.round((shift.totalCents * 60) / totalMinutes))} pro Stunde · ${shift.entries.length} Personen`
              : 'Noch keine Stunden eingetragen'}
          </small>
        </div>

        <ul class="group" ref={listRef}>
          {shift.entries.map((e, i) => (
            <li key={e.personId} class="entry-row">
              <div class="entry-line">
                <span class="name">
                  {canSort && <span class="drag-handle inline" aria-hidden="true"><HandleIcon /></span>}
                  {e.name}
                  {needsCheck(e.start, e.end) && <span class="check-label">Zeit prüfen</span>}
                </span>
                <span class="amount">{formatEuro(shares[i])}</span>
              </div>
              <div class="entry-line times-row">
                <span class="times">
                  <TimeField aria-label={`Beginn ${e.name}`} value={e.start} onCommit={(v) => updateTimes(e.personId, 'start', v)} />
                  <span aria-hidden="true">–</span>
                  <TimeField aria-label={`Ende ${e.name}`} value={e.end} onCommit={(v) => updateTimes(e.personId, 'end', v)} />
                </span>
                <span class="hours">{formatMinutesAsHours(entryMinutes(e))} Std.</span>
              </div>
              <div class="select-wrap">
                <select
                  class="position-select"
                  aria-label={`Position ${e.name}`}
                  value={e.positionId ?? ''}
                  onChange={(ev) => {
                    const v = ev.currentTarget.value;
                    update((d) => setEntryPosition(d, shiftId, e.personId, v === '' ? null : v));
                  }}
                >
                  <option value="">– ohne Position –</option>
                  {positionOptions(data, e).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <ChevronDownIcon />
              </div>
            </li>
          ))}
          <li class="entry-line sum">
            <span class="name">Summe</span>
            <span class="hours">{formatMinutesAsHours(totalMinutes)} Std.</span>
            <span class="amount">{formatEuro(shares.reduce((a, b) => a + b, 0))}</span>
          </li>
        </ul>
        <p class="hint">Verteilung nur nach Arbeitszeit, auf den Cent gerundet. Restcents gehen an die größten Nachkommaanteile, damit die Summe exakt passt.</p>
      </div>
      <div class="footer">
        <button type="button" class="secondary-button wide" disabled={shift.entries.length === 0} onClick={() => setExporting(true)}><ShareIcon />Exportieren</button>
      </div>
      {exporting && <ExportSheet shift={shift} onClose={() => setExporting(false)} />}
    </>
  );
}
