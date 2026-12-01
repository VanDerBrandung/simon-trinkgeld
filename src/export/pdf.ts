import { allocate } from '../domain/allocate';
import { formatDate, formatEuro, formatHours } from '../domain/format';
import type { Shift } from '../domain/types';

const loadLibs = () => Promise.all([import('jspdf'), import('jspdf-autotable')]);

/**
 * Warms the jsPDF chunks. Called when the export sheet opens so that the PDF can be
 * built and handed to the iOS share sheet quickly, while the tap still counts as a user gesture.
 */
export async function preloadPdfLibs(): Promise<void> {
  await loadLibs();
}

/** Builds the shift PDF (A4, monochrome, everyone on one page). jsPDF is loaded on demand. */
export async function shiftToPdf(shift: Shift): Promise<Blob> {
  const [{ jsPDF }, { autoTable }] = await loadLibs();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const shares = allocate(shift.totalCents, shift.entries.map((e) => e.hours));
  const totalHours = shift.entries.reduce((a, e) => a + e.hours, 0);
  // jsPDF's standard fonts can't render U+00A0 reliably; use a normal space.
  const euro = (cents: number) => formatEuro(cents).replace(/ /g, ' ');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(`Trinkgeld – ${formatDate(shift.date)}`, 20, 25);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Gesamttrinkgeld: ${euro(shift.totalCents)}`, 20, 35);
  if (totalHours > 0) {
    doc.text(`ca. ${euro(Math.round(shift.totalCents / totalHours))} pro Stunde · ${shift.entries.length} Personen`, 20, 41);
  }

  autoTable(doc, {
    startY: 50,
    margin: { left: 20, right: 20 },
    head: [['Name', 'Stunden', 'Trinkgeld']],
    body: shift.entries.map((e, i) => [e.name, formatHours(e.hours), euro(shares[i])]),
    foot: [['Summe', formatHours(totalHours), euro(shares.reduce((a, b) => a + b, 0))]],
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 11, textColor: 20, cellPadding: 2.5 },
    headStyles: { fontStyle: 'bold', lineWidth: { bottom: 0.4 }, lineColor: 20 },
    footStyles: { fontStyle: 'bold', lineWidth: { top: 0.4 }, lineColor: 20 },
    columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' } },
    didParseCell: (data) => {
      if (data.section !== 'body' && data.column.index > 0) data.cell.styles.halign = 'right';
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 60;
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text('Verteilt nach Arbeitsstunden, auf den Cent gerundet.', 20, finalY + 10);
  return doc.output('blob');
}
