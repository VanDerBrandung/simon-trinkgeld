# Times, positions and analytics – Design

Date: 2026-12-01 · Status: draft, awaiting approval · Extends `2026-12-01-trinkgeld-pwa-design.md`

## Intent

The app is live and used by the shift lead. Two things are missing:

1. **Timesheet instead of hours** – per person the start and end time is entered (shifts usually run from evening into the next morning); hours are computed.
2. **Positions** – every person works at one station per shift (Mainfloor 1–5, Boiler 1–4, …). Refillers ("Auffüller") have no station, so the position is optional.

On top, an **analytics page** answers: *Are shifts and positions distributed fairly, and who worked how often?*

## Goals

- Per shift entry: optional position, start time, end time; hours derived automatically, overnight handled.
- Positions are a configurable, extensible, sortable list like the team (seeded with Mainfloor 1–5, Boiler 1–4).
- Shift overview and exports show who worked when, where, how long, and their tip.
- Analytics page with period selection, KPIs, charts per person and a person × position overview.

## Non-goals

- Multiple time blocks or position changes per person within one shift (decided: one row per person per shift, one position).
- Break deduction.
- Export of the analytics page; automatic fairness suggestions.
- Migration of existing data.

## Anti-goals

- Tip allocation changes its rule (still hours only, exact to the cent, largest remainder).
- Deleting/renaming a team member or position changes past shifts or past analytics.
- The analytics page hides people who had **zero** shifts in the period (that is exactly the unfairness to spot).

## Constraints

- Same stack and hosting as before (Vite, Preact, TS, PWA on GitHub Pages, local storage only, German UI).
- Existing stored shifts are discarded (decided by user).
- Must be usable one-handed on an iPhone at the end of a night shift.

## Approaches considered (charts)

| | Approach | Trade-off |
|---|---|---|
| A | Hand-built bars + shaded table | No dependency, tiny, exact styling; no animations/tooltips, more work for future chart types. |
| **B** | **Chart library (Chart.js 4)** | Ready-made charts, tooltips, easy to add trend charts later; ~70 KB more (lazy-loaded), theme must be configured. |

**Chosen: B – Chart.js** (decided by the user). Only the needed Chart.js components are registered and the analytics page is lazy-loaded, so the shift screens don't get heavier.

## Design

### Data model (localStorage key `trinkgeld:v2`)

```ts
type Person   = { id: string; name: string };
type Position = { id: string; name: string };
type ShiftEntry = {
  personId: string; name: string;                    // name snapshot
  positionId: string | null; positionName: string | null; // snapshot, null = ohne Position
  start: string; end: string;                        // "HH:MM", 24h
};
type Shift = {
  id: string; date: string;           // YYYY-MM-DD = day the shift starts
  defaultStart: string; defaultEnd: string;
  totalCents: number; entries: ShiftEntry[];
  createdAt: string; updatedAt: string;
};
type AppData = { version: 2; team: Person[]; positions: Position[]; shifts: Shift[] };
```

- On first start of this version: if `trinkgeld:v1` exists it is removed; data starts empty with the team… **(call: the team list of v1 is carried over, only shifts are discarded – re-typing all names would be pointless)**; positions are seeded `Mainfloor 1`–`Mainfloor 5`, `Boiler 1`–`Boiler 4`.
- Unreadable v2 data keeps the existing backup behaviour (copy to `trinkgeld:v2:corrupt-<ts>`).

### Time rules

- `minutes = (end − start + 1440) mod 1440`; end earlier than start ⇒ next day (22:00–06:00 = 8 h).
- `start == end` ⇒ 0 h and the row is flagged "Zeit prüfen" (a 24 h shift is not realistic).
- Allocation uses **minutes** (integers) as weights – same result as hours, no float noise.
- Hours shown with up to 2 decimals (22:00–05:45 = 7,75 Std.).

### Defaults

- A new shift gets default times from the **previous shift** (first ever: 22:00–06:00). Every selected person starts with these times and no position.
- Changing a shift's default times updates every entry whose times still equal the old default; individually changed entries stay.

### Screens

Tab bar: **Schichten · Auswertung · Team**.

1. **Schichten** – list unchanged (date, people, hours, total).
2. **Neue Schicht / Wer arbeitet?** – date, *Standard-Beginn* and *Standard-Ende* (native time pickers), team checklist.
3. **Übersicht** – total tip card unchanged; one card per person, two lines (fits 390 px):
   ```
   Anna                                   58,51 €
   [Boiler 1 ▾]   22:00 – 06:00         8 Std.
   ```
   Position via native select (`– ohne Position –` first), times via native time inputs. Sum row, export button unchanged.
4. **Team** – segmented control **Personen | Positionen**; both lists: add, delete (confirm), drag to sort. Deleting keeps snapshots in old shifts.
5. **Auswertung** (new)
   - Period: *Dieser Monat* (default) · *Letzter Monat* · *Letzte 3 Monate* · *Eigener Zeitraum* (von/bis). A shift belongs to the period by its `date`.
   - KPIs: Schichten, Stunden, Trinkgeld, Ø € pro Stunde.
   - **Wer wie oft** – horizontal Chart.js bar chart, one bar per person, metric switch *Schichten | Stunden | Trinkgeld*, sorted descending. Includes every current team member (also with 0) plus former members that appear in the period.
   - **Wer wo** – person × position table with counts, cells shaded by frequency, columns = positions in configured order, then former positions appearing in the period, then *ohne*. Horizontally scrollable, names sticky. **(call: rendered as an HTML table, not a Chart.js matrix plugin – numbers in cells are more legible on a phone and accessible; Chart.js is used for the bar chart.)**
   - Tap a person (bar or row) → list of their shifts in the period: date, position, start–end, hours, tip.
   - Empty period → "Keine Schichten in diesem Zeitraum".

### Export (per shift)

- CSV header: `Datum;Name;Position;Beginn;Ende;Stunden;Trinkgeld (EUR)`; empty position = empty cell; sum row `Summe;;;;;<hours>;<total>`.
- PDF table: Name · Position · Zeit · Stunden · Trinkgeld; rest unchanged.

### Testing

Unit tests for time math (overnight, equal times, quarter hours), allocation by minutes, default-time propagation, attendance/position snapshot behaviour, analytics aggregation (period filter, zero-shift members, former members/positions, matrix counts), CSV columns, v1→v2 start (team kept, shifts dropped, positions seeded).

## Left to the builder

- Exact Chart.js options (colors from the existing palette, no animation on first paint is fine).
- Date math for the period presets (local time, inclusive ranges).
- Visual details of segmented controls and cards, following the existing style.

## Release note

There is no `main` branch on the remote yet; the deploy workflow triggers on `main`. Releasing requires merging `dev` into `main` (or adjusting the trigger).
