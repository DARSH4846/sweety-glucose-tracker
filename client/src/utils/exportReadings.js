import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDisplayDate, getGlucoseTone, getTodayDate } from './dateHelpers';

function buildRangeText(fromDate, toDate) {
  if (fromDate && toDate) return `${formatDisplayDate(fromDate)} to ${formatDisplayDate(toDate)}`;
  if (fromDate) return `From ${formatDisplayDate(fromDate)}`;
  if (toDate) return `Up to ${formatDisplayDate(toDate)}`;
  return 'All Recorded Dates';
}

function summarize(rows) {
  if (!rows.length) return { count: 0, highest: '-', lowest: '-', average: '-' };
  const values = rows.map((r) => r.value);
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    count: rows.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: (sum / rows.length).toFixed(1),
  };
}

function getFileName(ext, fromDate, toDate) {
  const tag = fromDate || toDate ? `${fromDate || 'start'}_to_${toDate || 'latest'}` : getTodayDate();
  return `sweety-readings-${tag}.${ext}`;
}

export function exportCsv(rows, { fromDate, toDate }) {
  const header = 'Date,Time Slot,Glucose (mg/dl),Status\n';
  const body = rows
    .map((r) => `${r.date},"${r.slot}",${r.value},${getGlucoseTone(r.value).label}`)
    .join('\n');
  const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = getFileName('csv', fromDate, toDate);
  link.click();
  URL.revokeObjectURL(url);
}

export function exportExcel(rows, { patientName, fromDate, toDate }) {
  const stats = summarize(rows);
  const summaryRows = [
    ['Sweety — Blood Glucose Report'],
    ['Patient', patientName || 'Patient'],
    ['Date Range', buildRangeText(fromDate, toDate)],
    ['Total Readings', stats.count],
    ['Highest (mg/dl)', stats.highest],
    ['Lowest (mg/dl)', stats.lowest],
    ['Average (mg/dl)', stats.average],
  ];

  const dataRows = rows.map((r) => ({
    Date: formatDisplayDate(r.date),
    'Time Slot': r.slot,
    'Glucose (mg/dl)': r.value,
    Status: getGlucoseTone(r.value).label,
  }));

  const wb = XLSX.utils.book_new();
  const wsReadings = XLSX.utils.json_to_sheet(dataRows);
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);

  wsReadings['!cols'] = [{ wch: 15 }, { wch: 20 }, { wch: 16 }, { wch: 12 }];
  wsSummary['!cols'] = [{ wch: 20 }, { wch: 28 }];

  XLSX.utils.book_append_sheet(wb, wsReadings, 'Readings');
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
  XLSX.writeFile(wb, getFileName('xlsx', fromDate, toDate));
}

export function exportPdf(rows, { patientName, fromDate, toDate }) {
  const stats = summarize(rows);
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.setTextColor(109, 40, 217);
  doc.text('Sweety — Blood Glucose Report', 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(75, 85, 99);
  doc.text(`Patient: ${patientName || 'Patient'}`, 14, 26);
  doc.text(`Date Range: ${buildRangeText(fromDate, toDate)}`, 14, 32);
  doc.text(
    `Count: ${stats.count}   |   Highest: ${stats.highest} mg/dl   |   Lowest: ${stats.lowest} mg/dl   |   Average: ${stats.average} mg/dl`,
    14,
    38
  );

  autoTable(doc, {
    startY: 45,
    head: [['Date', 'Time Slot', 'Glucose (mg/dl)', 'Status']],
    body: rows.map((r) => [
      formatDisplayDate(r.date),
      r.slot,
      String(r.value),
      getGlucoseTone(r.value).label,
    ]),
    headStyles: { fillColor: [109, 40, 217] },
    styles: { fontSize: 9.5 },
  });

  doc.save(getFileName('pdf', fromDate, toDate));
}

