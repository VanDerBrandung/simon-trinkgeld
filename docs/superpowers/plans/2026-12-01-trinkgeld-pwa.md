# Trinkgeld PWA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Offline-capable iPhone web app that splits a shift's tips by hours worked, stores shifts locally and exports each shift as PDF and CSV.

**Architecture:** Static Vite/Preact SPA. Pure domain functions (parsing, allocation, state transitions) are unit-tested; a thin storage module persists `AppData` to localStorage; screens call the pure actions and save. GitHub Actions builds and deploys `dist/` to GitHub Pages.

**Tech Stack:** Vite, TypeScript, Preact (`@preact/preset-vite`), `vite-plugin-pwa`, `jspdf` + `jspdf-autotable`, `sortablejs`, Vitest (+ jsdom).

**Spec:** `docs/superpowers/specs/2026-12-01-trinkgeld-pwa-design.md`

## Global Constraints

- Vite `base: '/simon-trinkgeld/'`; manifest `start_url`/`scope` `/simon-trinkgeld/`, `display: standalone`, name "Trinkgeld", `theme_color`/`background_color` `#0B0B0B`.
- Money stored as integer cents; hours as numbers ≤ 2 decimals.
- localStorage key `trinkgeld:v1`; `AppData.version === 1`.
- Colors: bg `#0B0B0B`, surface `#171717`/`#232323`, border `#262626`, text `#E7E5E0`, muted `#9A9893`, icon-muted `#7A7976`; primary button = light pill (`#E7E5E0` bg, `#0B0B0B` text, radius 999px). Font: Montserrat (self-hosted via `@fontsource/montserrat`) with `system-ui` fallback.
- No GOTEC logo anywhere in the repo's app code or assets.
- UI copy German; code, comments, commits English. Touch targets ≥ 44px.
- CSV: UTF-8 BOM, `;`, decimal comma, header `Datum;Name;Stunden;Trinkgeld (EUR)`, last row `Summe`. Filenames `trinkgeld-YYYY-MM-DD.csv|pdf`.

## Review Focus

1. Typing an intermediate value ("7," or "") into hours/total must not be reformatted or jump while typing; inputs keep their raw string until blur.
2. Total typed as "1.234,50", "186.5", "186,50 €" must parse to the obvious cents value.
3. Removing/renaming a team member must leave existing shifts (names, hours, shares) unchanged.
4. Corrupt or foreign JSON under the storage key must not crash the app or be silently overwritten (back it up to `trinkgeld:v1:corrupt-<timestamp>`).
5. Export on a browser without `navigator.canShare({files})` (desktop) must fall back to a download.

---

### Task 1: Scaffold, PWA config and CI

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/app.tsx` (placeholder), `src/styles.css`, `.gitignore`, `.github/workflows/deploy.yml`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`, `src/smoke.test.ts`

**Interfaces:**
- Produces: scripts `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`), `preview`.

- [ ] **Step 1:** Create the files; `vite.config.ts` uses `preact()` and `VitePWA({ registerType: 'autoUpdate', manifest: {...Global Constraints}, workbox: { globPatterns: ['**/*.{js,css,html,png,woff2}'] } })`; Vitest `environment: 'jsdom'`. `index.html` sets `<meta name="apple-mobile-web-app-capable" content="yes">`, `apple-mobile-web-app-status-bar-style` `black-translucent`, `viewport-fit=cover`, `lang="de"`.
- [ ] **Step 2:** Icons: neutral "€" glyph, light on `#0B0B0B`, generated with a script (not committed) at 192/512/180 px.
- [ ] **Step 3:** Workflow: on push to `main` + `workflow_dispatch`; jobs `build` (checkout, setup-node 22 with npm cache, `npm ci`, `npm test`, `npm run build`, `actions/upload-pages-artifact` path `dist`) and `deploy` (`actions/deploy-pages`, permissions `pages: write`, `id-token: write`, environment `github-pages`).
- [ ] **Step 4:** `src/smoke.test.ts`: `expect(1).toBe(1)`. Run `npm test` → 1 passed; `npm run build` → `dist/manifest.webmanifest` and `dist/sw.js` exist.
- [ ] **Step 5:** Commit `chore: scaffold vite preact pwa with pages deploy`.

### Task 2: Parsing and allocation

**Files:**
- Create: `src/domain/types.ts`, `src/domain/parse.ts`, `src/domain/allocate.ts`, `src/domain/format.ts`
- Test: `src/domain/parse.test.ts`, `src/domain/allocate.test.ts`

**Interfaces:**
- Produces: types `Person`, `ShiftEntry`, `Shift`, `AppData` exactly as in the spec; `parseDecimal(input: string): number | null`; `parseEuroToCents(input: string): number | null`; `allocate(totalCents: number, hours: number[]): number[]`; `formatEuro(cents: number): string` ("186,50 €"); `formatHours(h: number): string` ("7,5"); `formatDate(iso: string): string` ("Sa, 28.11.2026").

- [ ] **Step 1: Failing tests**
  - `parseDecimal`: `"7,5"→7.5`, `"7.5"→7.5`, `" 8 "→8`, `""→null`, `"abc"→null`, `"-1"→null`.
  - `parseEuroToCents`: `"186,50"→18650`, `"186.5"→18650`, `"186,50 €"→18650`, `"1.234,50"→123450`, `"0"→0`, `"x"→null`.
  - `allocate(18650,[8,6,7.5,4])` → `[5851,4388,5486,2925]` and sum 18650.
  - `allocate(100,[1,1,1])` → `[34,33,33]` (tie → earlier wins).
  - `allocate(1000,[0,0])` → `[0,0]`; `allocate(1000,[])` → `[]`; `allocate(999,[2,0,1])` → `[666,0,333]`.
  - Property: for 200 random cases (total 0–100000, 1–12 people, hours 0–12 in 0.25 steps, at least one > 0) sum equals total and every share ≥ 0.
  - `formatEuro(18650)` → `"186,50 €"`; `formatHours(7.5)` → `"7,5"`; `formatDate("2026-11-28")` → `"Sa, 28.11.2026"`.
- [ ] **Step 2:** `npm test` → FAIL (modules missing).
- [ ] **Step 3:** Implement. `allocate` = largest-remainder exactly as in spec (stable sort by fraction desc, index asc). Parsing: strip whitespace and `€`; if both `.` and `,` present, drop `.`; replace `,` with `.`; reject non-finite or negative. Format via `Intl.NumberFormat('de-DE')`; `formatDate` builds from the ISO parts (no timezone shift).
- [ ] **Step 4:** `npm test` → all pass.
- [ ] **Step 5:** Commit `feat: tip allocation and input parsing`.

### Task 3: State actions and storage

**Files:**
- Create: `src/domain/actions.ts`, `src/storage/store.ts`, `src/storage/useAppData.ts`
- Test: `src/domain/actions.test.ts`, `src/storage/store.test.ts`

**Interfaces:**
- Consumes: Task 2 types.
- Produces (all pure, return new `AppData`): `emptyData(): AppData`; `addPerson(d, name)` (trimmed, ignores empty); `removePerson(d, id)`; `renamePerson(d, id, name)`; `moveTeamMember(d, from: number, to: number)`; `createShift(d, date: string, personIds: string[]): { data: AppData; shiftId: string }`; `setAttendance(d, shiftId, personIds)`; `setHours(d, shiftId, personId, hours: number)`; `setTotal(d, shiftId, cents: number)`; `setShiftDate(d, shiftId, date)`; `deleteShift(d, shiftId)`; `sortedShifts(d): Shift[]` (date desc, then createdAt desc). Storage: `loadData(s: Storage = localStorage): AppData`, `saveData(d: AppData, s: Storage = localStorage): void`, `STORAGE_KEY = 'trinkgeld:v1'`. Hook: `useAppData(): [AppData, (fn: (d: AppData) => AppData) => void]` (applies fn, saves, re-renders).

- [ ] **Step 1: Failing tests**
  - `createShift` entries follow current team order, hours 0, totalCents 0, names snapshotted.
  - `setAttendance` keeps hours of people who stay, drops removed, appends added in team order.
  - `removePerson` and `renamePerson` leave an existing shift's entries deep-equal to before (Review Focus 3).
  - `moveTeamMember(d,0,2)` on [A,B,C] → [B,C,A].
  - `setHours` rounds to 2 decimals; `updatedAt` changes.
  - `sortedShifts` ordering.
  - Store: round-trip save/load; missing key → `emptyData()`; invalid JSON or `version !== 1` → returns `emptyData()` and copies raw value to a key starting `trinkgeld:v1:corrupt-` (Review Focus 4); use an in-memory `Storage` stub.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement; ids via `crypto.randomUUID()`. In `main.tsx` call `navigator.storage?.persist?.()` once.
- [ ] **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Commit `feat: app state actions and local persistence`.

### Task 4: CSV, PDF and sharing

**Files:**
- Create: `src/export/csv.ts`, `src/export/pdf.ts`, `src/export/share.ts`
- Test: `src/export/csv.test.ts`, `src/export/share.test.ts`

**Interfaces:**
- Consumes: `allocate`, formatters, `Shift`.
- Produces: `shiftToCsv(shift: Shift): string`; `shiftToPdf(shift: Shift): Blob`; `exportFileName(shift: Shift, ext: 'csv' | 'pdf'): string`; `shareOrDownload(blob: Blob, fileName: string): Promise<void>`.

- [ ] **Step 1: Failing tests**
  - `shiftToCsv` for the 28.11.2026 example: starts with `﻿`, header line exactly `Datum;Name;Stunden;Trinkgeld (EUR)`, row `28.11.2026;Anna;8;58,51`, last line `Summe;;25,5;186,50`, lines joined with `\r\n`. A name containing `;` or `"` is quoted and escaped.
  - `exportFileName` → `trinkgeld-2026-11-28.csv`.
  - `shareOrDownload`: with `navigator.canShare` returning true calls `navigator.share({ files: [File] })`; without it creates an `<a download>` and clicks it (Review Focus 5). Mock both. A rejected share with `AbortError` resolves silently.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. PDF (jsPDF A4 portrait + `autoTable`): title "Trinkgeld – <formatDate>", lines "Gesamttrinkgeld: …" and "≈ … € pro Stunde", table head Name / Stunden / Trinkgeld with right-aligned numbers, foot row Summe, small grey note "Verteilt nach Arbeitsstunden, auf den Cent gerundet." Monochrome, no logo. Load jsPDF via dynamic `import()` so it is not in the initial bundle.
- [ ] **Step 4:** `npm test` → pass.
- [ ] **Step 5:** Commit `feat: csv and pdf export with share sheet`.

### Task 5: Screens

**Files:**
- Create: `src/app.tsx` (replace placeholder), `src/screens/ShiftList.tsx`, `src/screens/Attendance.tsx`, `src/screens/Overview.tsx`, `src/screens/Team.tsx`, `src/components/TabBar.tsx`, `src/components/ExportSheet.tsx`, `src/components/NumberField.tsx`
- Modify: `src/styles.css`
- Test: `src/components/NumberField.test.tsx`

**Interfaces:**
- Consumes: everything above.
- Produces: in-memory navigation state `type View = { tab: 'shifts' | 'team' } | { screen: 'attendance' | 'overview'; shiftId: string }` (no router; Back returns to list).

- [ ] **Step 1: Failing test** `NumberField` (props `value: number`, `format: (n) => string`, `parse: (s) => number | null`, `onCommit: (n: number) => void`): typing "7," keeps "7," displayed and calls `onCommit(7)`; on blur shows `format(7)`; typing "abc" doesn't call `onCommit` and shows an invalid state (Review Focus 1). Use `@testing-library/preact`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement screens matching the mockup layout and Global Constraints:
  - ShiftList: header "Schichten", round "+" button (`aria-label="Neue Schicht"`) → `createShift(today, all team ids)` then Attendance; rows date / "n Personen · x Std." / total; delete via an edit toggle with `confirm("Schicht vom … löschen?")`; empty state "Noch keine Schichten".
  - Attendance: `<input type="date">` bound to `setShiftDate`, checklist toggling `setAttendance`, counter "x von y ausgewählt", button "Weiter zu Stunden" (disabled if none selected); empty-team hint linking to Team.
  - Overview: total `NumberField` with `inputmode="decimal"`, rows with −/+ (0.5 h, min 0) and hours `NumberField`, share via `allocate`; sum row; "≈ x € pro Stunde"; "Personen" back to Attendance; "Fertig" to list; "Exportieren" opens ExportSheet (CSV / PDF → `shareOrDownload`).
  - Team: add field + button, rows with drag handle (SortableJS `handle: '.drag-handle'`, `onEnd` → `moveTeamMember`), delete with `confirm`.
  - Safe-area padding via `env(safe-area-inset-*)`.
- [ ] **Step 4:** `npm test` and `npm run build` → pass.
- [ ] **Step 5:** Commit `feat: shift, attendance, overview and team screens`.

### Task 6: README and final verification

**Files:**
- Create: `README.md` (German: what it is, install on iPhone, local dev commands, the manual GitHub steps from the spec)

- [ ] **Step 1:** Write README.
- [ ] **Step 2:** `npm ci && npm test && npm run build` from clean → all green; `npx vite preview --port 4173` and open `/simon-trinkgeld/` at 390×844: create team, shift, enter hours/total, CSV and PDF download, reload keeps data.
- [ ] **Step 3:** Commit `docs: readme with install and deploy steps`.
