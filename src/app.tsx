import { useState } from 'preact/hooks';
import { lazy, Suspense } from 'preact/compat';
import { createShift, deleteShift } from './domain/actions';
import { useAppData } from './storage/useAppData';
import { TabBar, type Tab } from './components/TabBar';
import { ShiftList } from './screens/ShiftList';
import { Attendance } from './screens/Attendance';
import { Overview } from './screens/Overview';
import { Team } from './screens/Team';
import { shiftDateFor } from './domain/format';
import { saveBackup } from './export/backupFile';

// Chart.js is only needed on the analytics tab: keep it out of the main bundle.
const Analytics = lazy(() => import('./screens/Analytics').then((m) => ({ default: m.Analytics })));

type View =
  | { tab: Tab }
  | { screen: 'attendance'; shiftId: string; isNew: boolean }
  | { screen: 'overview'; shiftId: string };

export function App() {
  const [data, update] = useAppData();
  const [view, setView] = useState<View>({ tab: 'shifts' });
  // Re-render the shift list after a backup so the reminder disappears.
  const [, setBackupTick] = useState(0);

  if ('tab' in view) {
    return (
      <div class="screen">
        {view.tab === 'shifts' ? (
          <ShiftList
            data={data}
            update={update}
            onOpen={(shiftId) => setView({ screen: 'overview', shiftId })}
            onBackup={() => {
              saveBackup(data)
                .then((saved) => { if (saved) setBackupTick((n) => n + 1); })
                .catch((err: Error) => alert(`Backup fehlgeschlagen: ${err.message}`));
            }}
            onNew={() => {
              const { data: next, shiftId } = createShift(data, shiftDateFor(new Date()), data.team.map((p) => p.id));
              update(() => next);
              setView({ screen: 'attendance', shiftId, isNew: true });
            }}
          />
        ) : view.tab === 'analytics' ? (
          <Suspense fallback={<div class="scroll"><p class="empty muted">Lade …</p></div>}>
            <Analytics data={data} />
          </Suspense>
        ) : (
          <Team data={data} update={update} />
        )}
        <TabBar active={view.tab} onSelect={(tab) => setView({ tab })} />
      </div>
    );
  }

  if (view.screen === 'attendance') {
    return (
      <div class="screen">
        <Attendance
          data={data}
          update={update}
          shiftId={view.shiftId}
          onBack={() => {
            // A freshly created shift that is left without entering anything is discarded.
            const s = data.shifts.find((x) => x.id === view.shiftId);
            if (view.isNew && s && s.totalCents === 0 && s.entries.every((e) => e.positionId === null && e.start === s.defaultStart && e.end === s.defaultEnd)) {
              update((d) => deleteShift(d, view.shiftId));
            }
            setView({ tab: 'shifts' });
          }}
          onNext={() => setView({ screen: 'overview', shiftId: view.shiftId })}
          onTeam={() => {
            update((d) => deleteShift(d, view.shiftId));
            setView({ tab: 'team' });
          }}
        />
      </div>
    );
  }

  return (
    <div class="screen">
      <Overview
        data={data}
        update={update}
        shiftId={view.shiftId}
        onPeople={() => setView({ screen: 'attendance', shiftId: view.shiftId, isNew: false })}
        onDone={() => setView({ tab: 'shifts' })}
      />
    </div>
  );
}
