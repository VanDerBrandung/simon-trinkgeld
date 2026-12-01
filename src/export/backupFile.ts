import { backupFileName, createBackup } from '../domain/backup';
import type { AppData } from '../domain/types';
import { setLastBackup } from '../storage/backupMeta';
import { shareOrDownload } from './share';

/** Hands the backup file to the share sheet (or downloads it). Returns true unless the user cancelled. */
export async function saveBackup(d: AppData, now = new Date()): Promise<boolean> {
  const blob = new Blob([createBackup(d, now)], { type: 'application/json' });
  const outcome = await shareOrDownload(blob, backupFileName(now));
  if (outcome === 'cancelled') return false;
  setLastBackup(now.toISOString());
  return true;
}
