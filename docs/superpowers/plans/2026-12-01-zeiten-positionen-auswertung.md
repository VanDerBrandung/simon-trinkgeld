# Times, Positions and Analytics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace per-person hours by start/end times, add an optional configurable position per entry, and add an analytics page (period, KPIs, Chart.js bar chart, person × position table, per-person shift list).

**Architecture:** Pure domain modules (`time`, `actions`, `analytics`) carry all logic and are unit-tested; storage moves to `trinkgeld:v2` with a one-time v1 start (team kept, shifts dropped); screens are thin Preact views. The analytics screen and Chart.js are lazy-loaded.

**Tech Stack:** existing (Vite 8, Preact 11, TS 7, vite-plugin-pwa, jsPDF, SortableJS, Vitest) + `chart.js@^4.6`.

**Spec:** `docs/superpowers/specs/2026-12-01-zeiten-positionen-auswertung-design.md` (extends `docs/superpowers/specs/2026-12-01-trinkgeld-pwa-design.md`)

## Global Constraints

- Work on branch `dev` in `C:\Projects\simon-trinkgeld` (device shell: `$HOME/mnt/simon-trinkgeld`). Commit per task; never push.
- Tip rule unchanged: largest remainder, exact to the cent; weights are entry **minutes** (integers).
- Times are `"HH:MM"` 24h strings; `minutes = (end − start + 1440) mod 1440`; `start == end` ⇒ 0 and flagged "Zeit prüfen".
- Storage key `trinkgeld:v2`, `AppData.version === 2`; legacy key `trinkgeld:v1`; corrupt backup prefix `trinkgeld:v2:corrupt-`.
- Seed positions exactly: `Mainfloor 1`…`Mainfloor 5`, `Boiler 1`…`Boiler 4` (in that order).
- First-ever default shift times `22:00`–`06:00`; new shifts copy `defaultStart/defaultEnd` from the most recently created shift.
- Snapshots: entries store `name` and `positionName`; deleting/renaming team members or positions never changes past shifts or analytics.
- UI German, code/commits English, existing palette and components (`src/styles.css`), touch targets ≥ 44 px, works at 390 × 844.
- Vitest default env is `node`; DOM tests need `// @vitest-environment jsdom` as first line.
- Commit messages end with:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01B4qNq6JN9Ar3jF5pbayfnh`

## Review Focus

1. Clearing a native time input (iOS "Zurücksetzen") yields `""` – must not be stored; the field reverts to the previous time.
2. A shift whose date is the last day of the period but runs past midnight belongs to that period (period filter uses `shift.date` only).
3. A former team member / deleted position that appears in the period still shows in chart, table and detail list under its snapshot name.
4. Two different people with the same name stay separate rows in analytics (grouped by `personId`, not name).
5. Analytics period "Letzter Monat" in January must return December of the previous year.

---

### Task 1: Domain v2 – types, time math, actions

**Files:**
- Modify: `src/domain/types.ts`, `src/domain/actions.ts`
- Create: `src/domain/time.ts`, `src/domain/shift.ts`
- Test: `src/domain/time.test.ts`, `src/domain/shift.test.ts`, `src/domain/actions.test.ts` (rewrite)

**Interfaces:**
- Produces types (exactly as spec): `Person`, `Position`, `ShiftEntry { personId, name, positionId: string|null, positionName: string|null, start, end }`, `Shift { id, date, defaultStart, defaultEnd, totalCents, entries, createdAt, updatedAt }`, `AppData { version: 2; team; positions; shifts }`.
- `time.ts`: `parseTime(s: string): number | null` (minutes since 00:00, null for invalid/empty), `durationMinutes(start: string, end: string): number`, `needsCheck(start: string, end: string): boolean`, `formatMinutesAsHours(min: number): string` ("7,75").
- `shift.ts`: `entryMinutes(e: ShiftEntry): number`, `shiftMinutes(s: Shift): number`, `shiftShares(s: Shift): number[]` (= `allocate(totalCents, entries.map(entryMinutes))`).
- `actions.ts`: `DEFAULT_TIMES = { start: '22:00', end: '06:00' }`, `SEED_POSITIONS: string[]`, `emptyData(): AppData` (seeded positions), `addPerson/removePerson/renamePerson/moveTeamMember` (unchanged signatures), `addPosition(d, name)`, `removePosition(d, id)`, `movePosition(d, from, to)`, `lastDefaults(d): { start: string; end: string }`, `createShift(d, date, personIds): { data; shiftId }` (defaults from `lastDefaults`), `setAttendance(d, shiftId, personIds)` (new entries get the shift's defaults, `positionId: null`), `setEntryTimes(d, shiftId, personId, start, end)`, `setEntryPosition(d, shiftId, personId, positionId: string | null)`, `setShiftDefaults(d, shiftId, start, end)`, `setTotal`, `setShiftDate`, `deleteShift`, `sortedShifts` (unchanged). `setHours` is removed.

- [ ] **Step 1: Failing tests**
  - time: `durationMinutes('22:00','06:00') === 480`; `('18:30','23:15') === 285`; `('22:00','05:45') === 465`; `('22:00','22:00') === 0` and `needsCheck` true; `parseTime('')`, `parseTime('25:00')`, `parseTime('7:5')` → null; `parseTime('06:00') === 360`; `formatMinutesAsHours(465) === '7,75'`, `(480) === '8'`.
  - shift: `shiftShares` for entries 22:00–06:00 (8h), 22:00–04:00 (6h), 22:00–05:30 (7,5h), 00:00–04:00 (4h) with 18650 → `[5851, 4388, 5485, 2926]`.
  - actions: `emptyData().positions.map(p => p.name)` equals SEED_POSITIONS; first `createShift` uses 22:00/06:00 and entries in team order with `positionId: null`; after `setShiftDefaults(…,'21:00','05:00')` on shift A, a new `createShift` copies 21:00/05:00; `setShiftDefaults` moves entries still on the old default and leaves an entry changed via `setEntryTimes`; `setEntryTimes` with `''` or `'25:00'` returns the data unchanged (Review Focus 1); `setEntryPosition` stores id + name snapshot, `null` clears both; `removePosition` and `renamePerson`/`removePerson` leave existing shift entries deep-equal; `setAttendance` keeps times/position of stayers and gives newcomers the shift defaults; `movePosition(d,0,2)` reorders.
- [ ] **Step 2:** `npx vitest run src/domain` → FAIL (missing modules / old shape).
- [ ] **Step 3:** Implement. `allocate.ts`, `parse.ts`, `format.ts` stay as they are.
- [ ] **Step 4:** `npx vitest run src/domain` → PASS. (Other suites may fail until Tasks 2–5; that's expected – note it in the report.)
- [ ] **Step 5:** Commit `feat: shift entries with times and positions`.

### Task 2: Storage v2 with v1 start

**Files:** Modify `src/storage/store.ts`, `src/storage/store.test.ts`

**Interfaces:**
- Consumes: Task 1 `AppData`, `emptyData`.
- Produces: `STORAGE_KEY = 'trinkgeld:v2'`, `LEGACY_KEY = 'trinkgeld:v1'`, `loadData(s?: Storage): AppData`, `saveData(d, s?)` (unchanged signatures). `useAppData` unchanged.

- [ ] **Step 1: Failing tests:** keys as above; round trip; nothing stored → `emptyData()`; v1 present (`{version:1, team:[{id:'a',name:'Anna'}], shifts:[…]}`) and no v2 → result has team `[Anna]`, `shifts: []`, seeded positions, `LEGACY_KEY` removed, v2 saved; corrupt v2 → backup under `trinkgeld:v2:corrupt-*`, returns `emptyData()`; corrupt v1 → ignored, removed, `emptyData()`.
- [ ] **Step 2:** `npx vitest run src/storage` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npx vitest run src/storage src/domain` → PASS.
- [ ] **Step 5:** Commit `feat: storage v2 keeps team and drops old shifts`.

### Task 3: Exports with position and times

**Files:** Modify `src/export/csv.ts`, `src/export/pdf.ts`, `src/export/csv.test.ts`, `src/export/pdf.test.ts`

**Interfaces:** Consumes `shiftShares`, `entryMinutes`, `formatMinutesAsHours`. Signatures of `shiftToCsv`, `shiftToPdf`, `exportFileName`, `preloadPdfLibs` unchanged.

- [ ] **Step 1: Failing tests (csv):** header exactly `Datum;Name;Position;Beginn;Ende;Stunden;Trinkgeld (EUR)`; row `28.11.2026;Anna;Boiler 1;22:00;06:00;8;58,51`; entry without position → `28.11.2026;Elif;;00:00;04:00;4;29,26`; sum row `Summe;;;;;25,5;186,50`; quoting test kept. pdf test updated to v2 shift shape.
- [ ] **Step 2:** `npx vitest run src/export` → FAIL.
- [ ] **Step 3:** Implement; PDF table columns Name · Position · Zeit (`22:00–06:00`) · Stunden · Trinkgeld, empty position `–`.
- [ ] **Step 4:** `npx vitest run src/export` → PASS.
- [ ] **Step 5:** Commit `feat: exports include position and times`.

### Task 4: Team screen with positions, three tabs

**Files:**
- Create: `src/components/SortableList.tsx`, `src/components/Segmented.tsx`
- Modify: `src/screens/Team.tsx`, `src/components/TabBar.tsx`, `src/components/Icons.tsx`, `src/styles.css`, `src/app.tsx` (tab type only; analytics tab renders a placeholder `<Analytics/>` stub until Task 7)
- Test: `src/components/Segmented.test.tsx`

**Interfaces:**
- `SortableList<T extends { id: string; name: string }>({ items, onMove(from, to), onRemove(item), removeLabel(item): string, confirmText(item): string })` – extracted from current Team list (SortableJS handle, revert-DOM-then-update pattern).
- `Segmented<V extends string>({ options: { value: V; label: string }[], value: V, onChange(v: V), label: string })` – buttons with `aria-pressed`.
- `type Tab = 'shifts' | 'analytics' | 'team'`; tab labels `Schichten`, `Auswertung`, `Team`.

- [ ] **Step 1: Failing test:** `Segmented` renders one button per option, marks the active one with `aria-pressed="true"`, calls `onChange('positions')` on click.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement; Team shows `Segmented` *Personen | Positionen*; both use `SortableList` + add field (placeholder `Name hinzufügen` / `Position hinzufügen`); hint for positions: "Positionen sind optional – z. B. Auffüller arbeiten ohne Position."
- [ ] **Step 4:** `npm test` (domain/storage/export/components green) and `npx tsc --noEmit`.
- [ ] **Step 5:** Commit `feat: manage positions next to team, three tabs`.

### Task 5: Shift screens with times and positions

**Files:** Modify `src/screens/Attendance.tsx`, `src/screens/Overview.tsx`, `src/screens/ShiftList.tsx`, `src/app.tsx`, `src/styles.css`; Create `src/components/TimeField.tsx`; Test `src/components/TimeField.test.tsx`

**Interfaces:** Consumes Task 1 actions/time/shift helpers. `TimeField({ value: string, onCommit(v: string), 'aria-label': string })` – native `<input type="time">`; commits only values `parseTime` accepts; on invalid/empty reverts to `value`.

- [ ] **Step 1: Failing test (jsdom):** change to `'05:30'` → `onCommit('05:30')`; change to `''` → no commit and input shows previous value (Review Focus 1).
- [ ] **Step 2:** run → FAIL. **Step 3:** implement:
  - Attendance: date + *Standard-Beginn* / *Standard-Ende* (`TimeField`, → `setShiftDefaults`) + checklist.
  - Overview: per person card, line 1 name + share; line 2 `<select>` (`– ohne Position –`, positions in order, plus the entry's snapshot position if deleted) → `setEntryPosition`, two `TimeField`s → `setEntryTimes`, hours via `formatMinutesAsHours`; `needsCheck` → small "Zeit prüfen" label; sum row with total hours. Remove hours stepper and `NumberField` usage for hours (keep `NumberField` for the total).
  - ShiftList: hours from `shiftMinutes`.
- [ ] **Step 4:** `npm test`, `npx tsc --noEmit`, `npm run build` → all green.
- [ ] **Step 5:** Commit `feat: timesheet entry with positions in shift screens`.

### Task 6: Analytics domain

**Files:** Create `src/domain/analytics.ts`; Test `src/domain/analytics.test.ts`

**Interfaces:**
- `type PeriodPreset = 'thisMonth' | 'lastMonth' | 'last3Months' | 'custom'`
- `periodRange(preset, today: string, custom?: { from: string; to: string }): { from: string; to: string }` – inclusive ISO dates; `last3Months` = first day of the month two months back … last day of current month.
- `NO_POSITION = '__none__'`
- `type PersonStats = { personId: string; name: string; shifts: number; minutes: number; cents: number; byPosition: Record<string, number>; entries: { shiftId: string; date: string; positionName: string | null; start: string; end: string; minutes: number; cents: number }[] }`
- `type Analysis = { from: string; to: string; shiftCount: number; totalMinutes: number; totalCents: number; columns: { key: string; name: string }[]; people: PersonStats[] }`
- `analyze(d: AppData, from: string, to: string): Analysis` – people = current team in team order (also with 0) + former members appearing (snapshot name, appended); columns = current positions in order + former positions appearing (key = positionId, snapshot name) + `{ key: NO_POSITION, name: 'ohne' }`; cents via `shiftShares`.

- [ ] **Step 1: Failing tests:** `periodRange('lastMonth','2027-01-15')` → `2026-12-01`…`2026-12-31` (Review Focus 5); `thisMonth` for `2026-02-10` → `2026-02-01`…`2026-02-28`; `last3Months` for `2026-12-01` → `2026-10-01`…`2026-12-31`; custom passes through. `analyze`: filters by `shift.date` inclusive (shift dated `2026-11-30` running to 06:00 is in November – Review Focus 2); team member without shifts appears with zeros; removed member and deleted position appear under snapshot names (Review Focus 3); two people named "Alex" with different ids stay two rows (Review Focus 4); `byPosition` counts and `NO_POSITION` column; totals equal sums of `shiftShares`.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** run → PASS.
- [ ] **Step 5:** Commit `feat: analytics aggregation by period`.

### Task 7: Analytics screen (Chart.js)

**Files:** Create `src/screens/Analytics.tsx`, `src/components/PersonChart.tsx`; Modify `src/app.tsx` (lazy import), `src/styles.css`, `package.json` (`chart.js`)

**Interfaces:** Consumes `periodRange`, `analyze`, `Segmented`. `PersonChart({ people: PersonStats[], metric: 'shifts' | 'minutes' | 'cents', onSelect(personId) })`.

- [ ] **Step 1:** `npm install chart.js@^4.6`.
- [ ] **Step 2:** Implement: period `Segmented` (*Dieser Monat · Letzter Monat · 3 Monate · Eigener*) + two date inputs for custom; KPI grid (Schichten, Stunden, Trinkgeld, Ø €/Std.); "Wer wie oft" with metric `Segmented` (*Schichten | Stunden | Trinkgeld*) and a horizontal bar chart (register only `BarController, BarElement, CategoryScale, LinearScale, Tooltip`; colors from palette; height = 36 px × people + 40; sorted desc; click → `onSelect`); "Wer wo" HTML table with sticky first column, horizontal scroll, cell background `rgba(231,229,224, 0.12 + 0.6 × count/max)` with dark text when > 0.5; tap row → detail list (date, position, start–end, hours, tip) with back button; empty period text "Keine Schichten in diesem Zeitraum". `app.tsx` loads `Analytics` via `lazy`/dynamic import with a small "Lade …" fallback.
- [ ] **Step 3:** `npm test`, `npx tsc --noEmit`, `npm run build` → green; main bundle (`index-*.js`) must not contain Chart.js (separate chunk in build output).
- [ ] **Step 4:** Commit `feat: analytics page with chart and position table`.

### Task 8: README and end-to-end check

**Files:** Modify `README.md`

- [ ] **Step 1:** README feature list: times, positions, Auswertung; note that the update drops old shifts but keeps the team.
- [ ] **Step 2:** `npm test && npm run build`; serve `dist` under `/simon-trinkgeld/` and click through at 390×844: positions list, new shift with 22:00–06:00 defaults, change one person to 22:00–05:45 + Boiler 1, tip 186,50, export CSV/PDF, Auswertung shows chart and table; no console errors.
- [ ] **Step 3:** Commit `docs: readme for times, positions and analytics`.
