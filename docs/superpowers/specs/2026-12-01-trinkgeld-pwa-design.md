# Trinkgeld PWA – Design

Date: 2026-12-01 · Status: draft, awaiting approval

## Intent

The shift lead of a bar/club needs to split the tips of a shift fairly among the staff who worked it, based solely on hours worked. Today this is done by hand. The tool runs on the shift lead's iPhone, must be trivial to install, and must not require any backend.

## Goals

- Maintain a default staff list (add, remove, reorder via drag & drop).
- Create a shift with a freely chosen date and tick who worked.
- Enter/adjust hours per person and the shift's total tip; see each person's share next to name and hours, live.
- Persist all shifts locally; reopen and edit past shifts.
- Export one shift as **PDF** (one document listing everyone, not per person) and as **CSV**.

## Non-goals

- Multi-device use or sync, user accounts, any server/database.
- Additional weighting factors (role, seniority, …) – hours only.
- Period/month reports, per-person payslips.
- App Store distribution or a native app.

## Anti-goals (would count as failure even if it "works")

- Shares that don't add up exactly to the entered total (lost/extra cents).
- Editing the staff list silently changing past shifts.
- Data leaving the device except through an explicit export by the user.
- The GOTEC logo appearing in the published app.

## Constraints

- Single user: the shift lead, on one iPhone. Only they have access.
- Installed via Safari → "Zum Home-Bildschirm"; must work offline afterwards.
- Hosted as static files on GitHub Pages (repo `VanDerBrandung/simon-trinkgeld`, served under `/simon-trinkgeld/`).
- UI language German; code, docs, commits English.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| A | Single HTML file, vanilla JS, no build | Zero tooling, but hand-written service worker/cache busting, no types, awkward tests. |
| **B** | **Vite + TypeScript + Preact + vite-plugin-pwa, jsPDF, SortableJS, Vitest, deployed by GitHub Actions** | Needs Node locally and a CI workflow; in return typed code, tested money logic, auto-generated self-updating service worker. |
| C | Like B but PDF via iOS print dialog | No PDF library, but a clumsy multi-step flow and known print quirks in home-screen web apps. |

**Chosen: B** (decided by the user).

## Design

### Screens (see mockup "Trinkgeld-Rechner – Mockup")

Bottom tab bar with **Schichten** and **Team**.

1. **Schichten** – list of shifts, newest date first: date, number of people, total hours, total tip. "+" creates a new shift. Tap opens the overview. Swipe or edit mode to delete (with confirmation).
2. **Schicht – Wer arbeitet?** – date input (native date picker, defaults to today), staff list in team order with checkmarks. "Weiter zu Stunden" → overview. Reachable again from the overview to change attendance.
3. **Übersicht** – editable total tip (€), per person: name, hours (± 0.5 h buttons and free decimal input), computed share; sum row (hours, distributed total); "≈ x € pro Stunde". "Exportieren" opens a sheet: CSV / PDF.
4. **Team** – add name, remove (with confirmation), reorder by drag handle (touch-capable).

Visual style: dark, monochrome, as in the mockup (background `#0B0B0B`, surfaces `#171717`/`#232323`, text `#E7E5E0`, muted `#9A9893`, primary buttons light pills with dark text, Montserrat with system fallback). **No logo** in the published app; app icon is a neutral glyph.

### Data model (localStorage, key `trinkgeld:v1`)

```ts
type Person = { id: string; name: string };
type ShiftEntry = { personId: string; name: string; hours: number }; // name snapshotted
type Shift = { id: string; date: string /* YYYY-MM-DD */; totalCents: number;
               entries: ShiftEntry[]; createdAt: string; updatedAt: string };
type AppData = { version: 1; team: Person[] /* array order = display order */; shifts: Shift[] };
```

- Money is stored as integer cents; hours as numbers (up to 2 decimals).
- Entries keep the name at the time of the shift, so renaming/removing team members never changes old shifts.
- Adding a person to a shift appends them in current team order; removing a person from a shift drops their hours.
- Several shifts on the same date are allowed.
- On first start, request `navigator.storage.persist()`; a `version` field allows later migrations.

### Distribution algorithm

```
cents_i_raw = totalCents * hours_i / sum(hours)
base_i      = floor(cents_i_raw)
rest        = totalCents - sum(base_i)
give +1 cent to the `rest` entries with the largest fractional part
(ties: earlier position in the shift list wins)
```

- If `sum(hours) == 0`: everyone 0, hint "Noch keine Stunden eingetragen".
- Invariant (tested): `sum(share_i) == totalCents` whenever `sum(hours) > 0`.
- Input parsing accepts `,` and `.` as decimal separator; negative or invalid → treated as 0 and flagged.

### Export

- **CSV**: UTF-8 with BOM, `;` separator, German number format (decimal comma) so German Excel opens it correctly. Columns `Datum;Name;Stunden;Trinkgeld (EUR)`, one row per person, final row `Summe`. File `trinkgeld-YYYY-MM-DD.csv`.
- **PDF** (jsPDF + autotable, generated on device): A4 portrait; title "Trinkgeld – <Datum>", total tip, hourly rate, table Name / Stunden / Trinkgeld, sum row, small note on the rounding rule. File `trinkgeld-YYYY-MM-DD.pdf`.
- Delivery: `navigator.share({ files })` when supported (iOS share sheet: Mail, Dateien, WhatsApp …), otherwise a download link.

### Build & deployment

- Vite + Preact + TypeScript; `vite-plugin-pwa` (manifest, `autoUpdate` service worker, offline precache); `base: '/simon-trinkgeld/'`.
- Vitest unit tests for allocation, parsing, CSV generation.
- GitHub Actions: on push to `main` (and manual dispatch) → `npm ci`, `npm test`, `npm run build`, deploy `dist/` to GitHub Pages. Work happens on `dev`, merged to `main` to release.

### Manual GitHub steps (user)

1. Repo must be **public** for free GitHub Pages (or a paid plan for private).
2. Settings → Pages → Source: **GitHub Actions**.
3. Merge `dev` into `main` (or open a PR) to trigger the first deploy.
4. On the iPhone: open `https://vanderbrandung.github.io/simon-trinkgeld/` in Safari → Teilen → "Zum Home-Bildschirm".

## Left to the builder

- Component structure, state handling (plain Preact hooks + a small storage module are sufficient).
- Exact delete UX (swipe vs. edit mode), empty states, icon design.
- Whether Montserrat is self-hosted (preferred, for offline) or system font only.
