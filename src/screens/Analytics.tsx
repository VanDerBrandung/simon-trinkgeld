import { useMemo, useState } from 'preact/hooks';
import type { AppData } from '../domain/types';
import { analyze, periodRange, type Analysis, type PeriodPreset, type PersonStats } from '../domain/analytics';
import { formatDate, formatEuro, todayIso } from '../domain/format';
import { formatMinutesAsHours } from '../domain/time';
import { Segmented } from '../components/Segmented';
import { BackIcon } from '../components/Icons';
import { PersonChart, type Metric } from '../components/PersonChart';

const PERIODS: { value: PeriodPreset; label: string }[] = [
  { value: 'thisMonth', label: 'Dieser Monat' },
  { value: 'lastMonth', label: 'Letzter Monat' },
  { value: 'last3Months', label: '3 Monate' },
  { value: 'custom', label: 'Eigener' },
];

const METRICS: { value: Metric; label: string }[] = [
  { value: 'shifts', label: 'Schichten' },
  { value: 'minutes', label: 'Stunden' },
  { value: 'cents', label: 'Trinkgeld' },
];

/** "2026-11-28" → "28.11.2026" */
function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

export function Analytics({ data }: { data: AppData }) {
  const today = todayIso();
  const [preset, setPreset] = useState<PeriodPreset>('thisMonth');
  const [custom, setCustom] = useState(() => periodRange('thisMonth', today));
  const [metric, setMetric] = useState<Metric>('shifts');
  const [selected, setSelected] = useState<string | null>(null);

  const range = useMemo(() => {
    const r = periodRange(preset, today, custom);
    // A reversed custom range is read the other way round instead of showing nothing.
    return r.from <= r.to ? r : { from: r.to, to: r.from };
  }, [preset, today, custom.from, custom.to]);
  const analysis = useMemo(() => analyze(data, range.from, range.to), [data, range.from, range.to]);

  const person = selected ? analysis.people.find((p) => p.personId === selected) : undefined;
  if (person) return <PersonDetail person={person} analysis={analysis} onBack={() => setSelected(null)} />;

  // Clearing a native date input yields "" – keep the previous date then.
  const setDate = (which: 'from' | 'to', v: string) => {
    if (v) setCustom((c) => ({ ...c, [which]: v }));
  };

  const avg = analysis.totalMinutes > 0 ? formatEuro(Math.round((analysis.totalCents * 60) / analysis.totalMinutes)) : '–';

  return (
    <>
      <header class="header">
        <div>
          <span class="eyebrow">{shortDate(range.from)} – {shortDate(range.to)}</span>
          <h1>Auswertung</h1>
        </div>
      </header>
      <div class="scroll">
        <div class="field">
          <Segmented<PeriodPreset> label="Zeitraum" compact value={preset} onChange={setPreset} options={PERIODS} />
          {preset === 'custom' && (
            <div class="time-pair">
              <label class="field">
                <span class="section-label">Von</span>
                <input class="input" type="date" value={custom.from} onChange={(e) => setDate('from', e.currentTarget.value)} />
              </label>
              <label class="field">
                <span class="section-label">Bis</span>
                <input class="input" type="date" value={custom.to} onChange={(e) => setDate('to', e.currentTarget.value)} />
              </label>
            </div>
          )}
        </div>

        {analysis.shiftCount === 0 ? (
          <p class="empty muted">Keine Schichten in diesem Zeitraum</p>
        ) : (
          <>
            <dl class="kpi-grid">
              <div class="kpi"><dt>Schichten</dt><dd>{analysis.shiftCount}</dd></div>
              <div class="kpi"><dt>Stunden</dt><dd>{formatMinutesAsHours(analysis.totalMinutes)}</dd></div>
              <div class="kpi"><dt>Trinkgeld</dt><dd>{formatEuro(analysis.totalCents)}</dd></div>
              <div class="kpi"><dt>Ø € / Std.</dt><dd>{avg}</dd></div>
            </dl>

            <section class="field">
              <h2 class="section-label">Wer wie oft</h2>
              <Segmented<Metric> label="Kennzahl" compact value={metric} onChange={setMetric} options={METRICS} />
              <div class="group chart-group">
                <PersonChart people={analysis.people} metric={metric} onSelect={setSelected} />
              </div>
              <p class="hint">Antippen zeigt die Schichten einer Person.</p>
            </section>

            <section class="field">
              <h2 class="section-label">Wer wo</h2>
              <PositionTable analysis={analysis} onSelect={setSelected} />
              <p class="hint">Anzahl Schichten je Position. Zeile antippen für Details.</p>
            </section>
          </>
        )}
      </div>
    </>
  );
}

function PositionTable({ analysis, onSelect }: { analysis: Analysis; onSelect: (personId: string) => void }) {
  const max = Math.max(1, ...analysis.people.flatMap((p) => Object.values(p.byPosition)));
  return (
    <div class="matrix-wrap">
      <table class="matrix">
        <thead>
          <tr>
            <th scope="col" class="sticky">Name</th>
            {analysis.columns.map((c) => <th key={c.key} scope="col">{c.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {analysis.people.map((p) => (
            <tr key={p.personId} onClick={() => onSelect(p.personId)}>
              <th scope="row" class="sticky">
                <button type="button" onClick={(e) => { e.stopPropagation(); onSelect(p.personId); }}>{p.name}</button>
              </th>
              {analysis.columns.map((c) => {
                const n = p.byPosition[c.key] ?? 0;
                if (n === 0) return <td key={c.key} class="zero">–</td>;
                const alpha = 0.12 + 0.6 * (n / max);
                return (
                  <td key={c.key} style={{ background: `rgba(231,229,224, ${alpha.toFixed(3)})`, color: alpha > 0.5 ? '#0B0B0B' : undefined }}>
                    {n}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PersonDetail({ person, analysis, onBack }: { person: PersonStats; analysis: Analysis; onBack: () => void }) {
  return (
    <>
      <div class="nav-bar">
        <button type="button" class="link back" onClick={onBack}><BackIcon />Auswertung</button>
      </div>
      <header class="header compact">
        <div>
          <span class="eyebrow">{shortDate(analysis.from)} – {shortDate(analysis.to)}</span>
          <h1>{person.name}</h1>
        </div>
      </header>
      <div class="scroll">
        {person.entries.length === 0 ? (
          <p class="empty muted">Keine Schichten in diesem Zeitraum</p>
        ) : (
          <ul class="group">
            {person.entries.map((e, i) => (
              <li key={`${e.shiftId}-${i}`} class="entry-row">
                <div class="entry-line">
                  <span class="name">{formatDate(e.date)}</span>
                  <span class="amount">{formatEuro(e.cents)}</span>
                </div>
                <div class="entry-line second">
                  <span class="muted detail-pos">{e.positionName ?? 'ohne Position'}</span>
                  <span class="times">{e.start} – {e.end}</span>
                  <span class="hours">{formatMinutesAsHours(e.minutes)} Std.</span>
                </div>
              </li>
            ))}
            <li class="entry-line sum">
              <span class="name">{person.shifts === 1 ? '1 Schicht' : `${person.shifts} Schichten`}</span>
              <span class="hours">{formatMinutesAsHours(person.minutes)} Std.</span>
              <span class="amount">{formatEuro(person.cents)}</span>
            </li>
          </ul>
        )}
      </div>
    </>
  );
}
