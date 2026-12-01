import { useEffect, useState } from 'preact/hooks';
import type { Shift } from '../domain/types';
import { formatDate } from '../domain/format';
import { exportFileName, shiftToCsv } from '../export/csv';
import { preloadPdfLibs, shiftToPdf } from '../export/pdf';
import { shareOrDownload } from '../export/share';

export function ExportSheet({ shift, onClose }: { shift: Shift; onClose: () => void }) {
  const [busy, setBusy] = useState<'csv' | 'pdf' | null>(null);

  useEffect(() => {
    preloadPdfLibs().catch(() => {});
  }, []);

  async function run(kind: 'csv' | 'pdf') {
    setBusy(kind);
    try {
      const blob = kind === 'csv'
        ? new Blob([shiftToCsv(shift)], { type: 'text/csv;charset=utf-8' })
        : await shiftToPdf(shift);
      await shareOrDownload(blob, exportFileName(shift, kind));
      onClose();
    } catch (err) {
      alert(`Export fehlgeschlagen: ${(err as Error).message}`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div class="sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="export-title">
      <button type="button" class="sheet-dismiss" aria-label="Schließen" onClick={onClose} />
      <div class="sheet">
        <h2 id="export-title">Schicht exportieren</h2>
        <p class="muted">{formatDate(shift.date)} · öffnet das Teilen-Menü</p>
        <button type="button" class="sheet-option" disabled={busy !== null} onClick={() => run('csv')}>
          <span class="badge">CSV</span>
          <span><strong>{busy === 'csv' ? 'Wird erstellt …' : 'Als CSV'}</strong><small>Für Excel / Lohnabrechnung</small></span>
        </button>
        <button type="button" class="sheet-option" disabled={busy !== null} onClick={() => run('pdf')}>
          <span class="badge">PDF</span>
          <span><strong>{busy === 'pdf' ? 'Wird erstellt …' : 'Als PDF'}</strong><small>Übersicht für alle zum Weiterleiten</small></span>
        </button>
      </div>
    </div>
  );
}
