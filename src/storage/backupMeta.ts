export const LAST_BACKUP_KEY = 'trinkgeld:lastBackupAt';

/** When the last backup file was created (ISO), or null. Kept outside AppData so imports don't change it. */
export function getLastBackup(storage: Storage = localStorage): string | null {
  try {
    return storage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

export function setLastBackup(iso: string, storage: Storage = localStorage): void {
  try {
    storage.setItem(LAST_BACKUP_KEY, iso);
  } catch {
    // Not being able to remember the timestamp only means the reminder shows again.
  }
}
