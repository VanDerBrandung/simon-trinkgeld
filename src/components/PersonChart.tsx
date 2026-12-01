import { useEffect, useRef } from 'preact/hooks';
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';
import type { PersonStats } from '../domain/analytics';
import { formatEuro } from '../domain/format';
import { formatMinutesAsHours } from '../domain/time';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);
Chart.defaults.font.family = "Montserrat, Jost, 'Avenir Next', system-ui, sans-serif";

export type Metric = 'shifts' | 'minutes' | 'cents';

const TEXT = '#E7E5E0';
const MUTED = '#9A9893';
const GRID = '#262626';
const FONT = "Montserrat, Jost, 'Avenir Next', system-ui, sans-serif";

function formatValue(metric: Metric, v: number): string {
  if (metric === 'cents') return formatEuro(v);
  if (metric === 'minutes') return `${formatMinutesAsHours(v)} Std.`;
  return v === 1 ? '1 Schicht' : `${v} Schichten`;
}

/** Axis tick: compact values (whole euros / hours). */
function formatTick(metric: Metric, v: number): string {
  if (metric === 'cents') return `${Math.round(v / 100)} €`;
  if (metric === 'minutes') return formatMinutesAsHours(v);
  return String(v);
}

export function sortPeople(people: PersonStats[], metric: Metric): PersonStats[] {
  return [...people].sort((a, b) => b[metric] - a[metric] || a.name.localeCompare(b.name, 'de'));
}

export function PersonChart({
  people,
  metric,
  onSelect,
}: {
  people: PersonStats[];
  metric: Metric;
  onSelect: (personId: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const chart = useRef<Chart<'bar'> | null>(null);
  const sorted = useRef<PersonStats[]>([]);
  const metricRef = useRef<Metric>(metric);
  const select = useRef(onSelect);
  select.current = onSelect;

  sorted.current = sortPeople(people, metric);
  metricRef.current = metric;

  useEffect(() => {
    if (!canvas.current) return;
    const c = new Chart(canvas.current, {
      type: 'bar',
      data: { labels: [], datasets: [{ data: [], backgroundColor: TEXT, hoverBackgroundColor: TEXT, borderRadius: 4, barPercentage: 0.7, categoryPercentage: 0.9 }] },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        // Tapping anywhere on a person's row (also the name or a 0 bar) selects them.
        interaction: { mode: 'y', intersect: false },
        onClick: (_e, elements) => {
          const p = elements[0] ? sorted.current[elements[0].index] : undefined;
          if (p) select.current(p.personId);
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: GRID },
            border: { color: GRID },
            ticks: { color: MUTED, font: { family: FONT, size: 11 }, precision: 0, callback: (v) => formatTick(metricRef.current, Number(v)) },
          },
          y: {
            grid: { display: false },
            border: { color: GRID },
            ticks: { color: TEXT, font: { family: FONT, size: 13, weight: 500 }, autoSkip: false },
          },
        },
        plugins: {
          tooltip: {
            backgroundColor: '#232323',
            borderColor: GRID,
            borderWidth: 1,
            titleColor: TEXT,
            bodyColor: TEXT,
            titleFont: { family: FONT, weight: 600 },
            bodyFont: { family: FONT },
            displayColors: false,
            callbacks: { label: (item) => formatValue(metricRef.current, Number(item.raw)) },
          },
        },
      },
    });
    chart.current = c;
    return () => {
      c.destroy();
      chart.current = null;
    };
  }, []);

  useEffect(() => {
    const c = chart.current;
    if (!c) return;
    c.data.labels = sorted.current.map((p) => p.name);
    c.data.datasets[0].data = sorted.current.map((p) => p[metric]);
    c.update('none');
  });

  const height = 36 * people.length + 40;
  const summary = sorted.current.map((p) => `${p.name}: ${formatValue(metric, p[metric])}`).join(', ');

  return (
    <div class="chart-box" style={{ height: `${height}px` }}>
      <canvas ref={canvas} role="img" aria-label={summary} />
    </div>
  );
}
