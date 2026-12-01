# Backup & import – Design (short)

Date: 2026-12-01 · Status: approved by user in chat

**Intent:** Data lives only on the shift lead's iPhone. Losing the home-screen app or the phone loses everything. A manual backup file plus import (restore / move to a new phone) protects it without any server.

**Goals:** Export everything (team, positions, shifts) as one JSON file via the share sheet; import such a file and merge it without creating duplicates; remind when the last backup is older than 14 days.

**Non-goals:** automatic cloud sync; deletion tombstones (an item deleted locally but present in a backup comes back on import — accepted, main use is restore).

**Approaches:** (1) JSON file via share sheet + file input, merge by internal ids — chosen, the only option that needs no server and works offline; (2) automatic cloud backup (Dropbox/Gist) — deferred, needs accounts/tokens.

**Design**
- UI: Einstellungen gets a third segment **Daten** with "Backup sichern", "Letztes Backup: …", "Backup importieren" (file picker → preview with counts → confirm).
- File: `schichtbuch-backup-YYYY-MM-DD.json`, envelope `{ "app": "schichtbuch", "kind": "backup", "version": 2, "exportedAt": ISO, "data": AppData }`. Anything else is rejected with a clear message.
- Merge (pure function), matching by id only, never by name:
  - new person/position/shift ids are added (people/positions appended in file order);
  - same shift id on both sides → the one with the later `updatedAt` wins;
  - same person/position id → local name and local order stay.
- Last-backup timestamp in its own localStorage key `trinkgeld:lastBackupAt` (not part of AppData, so imports don't overwrite it). Set after a successful share/download.
- Reminder on the shift list when there is at least one shift and no backup yet or the last one is ≥ 14 days old: "Letztes Backup vor N Tagen · Jetzt sichern" (tap = backup).

**Left to the builder:** component structure, exact copy of messages.
