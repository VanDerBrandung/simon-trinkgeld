# Backup & Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** JSON backup export, merge-import by id, 14-day reminder. **Spec:** `docs/superpowers/specs/2026-12-01-backup-import-design.md`

## Global Constraints
- Envelope `{ app: 'schichtbuch', kind: 'backup', version: 2, exportedAt, data }`; file name `schichtbuch-backup-YYYY-MM-DD.json`.
- Merge by id only; shift conflict → later `updatedAt`; person/position conflict → local wins; local order kept, new appended.
- Reminder threshold 14 days; key `trinkgeld:lastBackupAt`.

## Review Focus
1. Importing the same backup twice changes nothing (idempotent, no duplicates).
2. A file that is valid JSON but not a backup (e.g. the CSV export renamed, `{}`) is rejected without touching data.
3. Two people with the same name but different ids both survive a merge.
4. Shift entries referencing a person not in the team still import (snapshot names).

### Task 1: Backup domain (`src/domain/backup.ts`, tests)
- `createBackup(d: AppData, now: Date): string`, `backupFileName(now: Date): string`, `parseBackup(text: string): { ok: true; data: AppData } | { ok: false; error: string }`, `mergeBackup(local: AppData, incoming: AppData): { data: AppData; summary: MergeSummary }` with `MergeSummary = { people: { added: number }; positions: { added: number }; shifts: { added: number; updated: number; unchanged: number } }`, `backupDue(lastIso: string | null, now: Date, hasShifts: boolean): boolean`, `daysSince(lastIso: string, now: Date): number`.
- Tests: round trip create→parse; rejects invalid JSON, `{}`, wrong app/kind/version, missing arrays, entries with wrong field types; merge adds new ids, keeps local names/order, newer shift wins, older/equal ignored, idempotent second import (Focus 1), same-name different-id (Focus 3), entries with unknown personId kept (Focus 4); `backupDue` null+shifts → true, 13 days → false, 14 days → true, no shifts → false.

### Task 2: Last-backup storage (`src/storage/backupMeta.ts`, tests)
- `LAST_BACKUP_KEY = 'trinkgeld:lastBackupAt'`, `getLastBackup(s?: Storage): string | null`, `setLastBackup(iso: string, s?: Storage): void`.

### Task 3: UI
- `src/components/BackupPanel.tsx` (Daten segment): backup button (createBackup → Blob `application/json` → `shareOrDownload` → `setLastBackup`), last-backup line, file input `accept="application/json,.json"` → parseBackup → preview (counts from mergeBackup) → confirm → `update(() => merged)`; errors shown inline.
- `src/screens/Team.tsx`: third segment `Daten`.
- `src/screens/ShiftList.tsx`: reminder banner via `backupDue`.
- Verify: `npm test`, `tsc`, build, headless click-through (backup download, import same file → "0 neu", import modified file).
