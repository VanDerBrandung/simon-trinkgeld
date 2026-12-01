import { useState } from 'preact/hooks';
import type { AppData } from '../domain/types';
import { setHours, setTotal } from '../domain/actions';
import { allocate } from '../domain/allocate';
import { formatDate, formatEuro, formatHours } from '../domain/format';
import { parseDecimal, parseEuroToCents } from '../domain/parse';
import type { Update } from '../storage/useAppData';
import { NumberField } from '../components/NumberField';
import { ExportSheet } from '../components/ExportSheet';
import { BackIcon, ShareIcon } from '../components/Icons';

type Props = { data: AppData; update: Update; shiftId: string; onPeople: () => void; onDone: () => void };

const STEP = 0.5;
const formatTotal = (cents: number) => (cents / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });

export function Overview({ data, update, shiftId, onPeople, onDone }: Props) {
  const [exporting, setExporting] = useState(false);
  const shift = data.shifts.find((s) => s.id === shiftId);
  if (!shift) return null;

  const hours = shift.entries.map((e) => e.hours);
  const shares = allocate(shift.totalCents, hours);
  const totalHours = hours.reduce((a, b) => a + b, 0);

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
            {totalHours > 0
              ? `≈ ${formatEuro(Math.round(shift.totalCents / totalHours))} pro Stunde · ${shift.entries.length} Personen`
              : 'Noch keine Stunden eingetragen'}
          </small>
        </div>

        <div class="table-head" aria-hidden="true"><span>Name</span><span>Stunden</span><span>Trinkgeld</span></div>
        <ul class="group">
          {shift.entries.map((e, i) => (
            <li key={e.personId} class="person-row">
              <span class="name">{e.name}</span>
              <span class="stepper">
                <button type="button" aria-label={`${e.name}: eine halbe Stunde weniger`} onClick={() => update((d) => setHours(d, shiftId, e.personId, Math.max(0, e.hours - STEP)))}>−</button>
                <NumberField
                  aria-label={`Stunden ${e.name}`}
                  value={e.hours}
                  format={formatHours}
                  parse={parseDecimal}
                  onCommit={(h) => update((d) => setHours(d, shiftId, e.personId, h))}
                />
                <button type="button" aria-label={`${e.name}: eine halbe Stunde mehr`} onClick={() => update((d) => setHours(d, shiftId, e.personId, e.hours + STEP))}>+</button>
              </span>
              <span class="amount">{formatEuro(shares[i])}</span>
            </li>
          ))}
          <li class="person-row sum">
            <span class="name">Summe</span>
            <span class="center">{formatHours(totalHours)} Std.</span>
            <span class="amount">{formatEuro(shares.reduce((a, b) => a + b, 0))}</span>
          </li>
        </ul>
        <p class="hint">Verteilung nur nach Stunden, auf den Cent gerundet. Restcents gehen an die größten Nachkommaanteile, damit die Summe exakt passt.</p>
      </div>
      <div class="footer">
        <button type="button" class="secondary-button wide" disabled={shift.entries.length === 0} onClick={() => setExporting(true)}><ShareIcon />Exportieren</button>
      </div>
      {exporting && <ExportSheet shift={shift} onClose={() => setExporting(false)} />}
    </>
  );
}
