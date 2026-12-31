import { fmtDate, todayISO } from './format';
import type { Donor } from './donors';
import { MODES, MODE_KEYS, TYPES, TYPE_KEYS, type Donation } from './types';

const RUPEES = '[>=10000000]"₹"##\\,##\\,##\\,##0.00;[>=100000]"₹"##\\,##\\,##0.00;"₹"##,##0.00';

/** Excel's own day number, so the date never shifts with the time zone. */
const excelDay = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5 + 25569; };

/** SheetJS is used for writing only; the app never opens a spreadsheet. */
async function save(name: string, sheets: { name: string; rows: unknown[][]; widths: number[]; moneyCols?: number[]; dateCols?: number[]; filter?: boolean }[]) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  for (const s of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(s.rows);
    ws['!cols'] = s.widths.map((wch) => ({ wch }));
    s.rows.forEach((row, r) => row.forEach((v, c) => {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      if (!cell) return;
      if (typeof v === 'number' && s.moneyCols?.includes(c)) cell.z = RUPEES;
      if (typeof v === 'number' && s.dateCols?.includes(c)) cell.z = 'dd mmm yyyy';
    }));
    if (s.filter) ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: s.rows.length - 1, c: s.rows[0].length - 1 } }) };
    XLSX.utils.book_append_sheet(wb, ws, s.name);
  }
  XLSX.writeFile(wb, name);
  return name;
}

export function exportReceipts(list: Donation[], filters: string) {
  const rows = [...list].sort((a, b) => a.serial - b.serial);
  const live = rows.filter((d) => d.status === 'ISSUED');
  const sum = (x: Donation[]) => x.reduce((t, d) => t + d.amount, 0);
  const line = (label: string, x: Donation[]) => [label, x.length, sum(x)];
  return save(`SAHYOG-receipts-${todayISO()}.xlsx`, [
    {
      name: 'Receipts',
      filter: true,
      widths: [15, 9, 15, 28, 13, 14, 30, 46, 14, 14, 20, 15, 10, 30, 10],
      moneyCols: [11], dateCols: [2],
      rows: [
        ['Receipt number', 'Serial', 'Donation date', 'Donor name', 'PAN', 'Mobile', 'Email', 'Address', 'Payment mode', 'Donation type', 'Reference', 'Amount (₹)', 'Status', 'Void reason', 'Reprints'],
        ...rows.map((d) => [d.receiptNo, d.serial, excelDay(d.donationDate), d.donorName, d.pan, d.mobile, d.email, d.address, MODES[d.mode].label, TYPES[d.type].label, d.reference, d.amount, d.status === 'VOID' ? 'VOID' : 'Issued', d.voidReason ?? '', Math.max(0, d.printCount - 1)]),
      ],
    },
    {
      name: 'Summary',
      widths: [30, 12, 20], moneyCols: [2],
      rows: [
        ['SAHYOG demo export: synthetic data', '', ''],
        ['Exported', fmtDate(todayISO()), ''],
        ['Filters', filters, ''],
        [],
        ['Void receipts are not counted in amounts', 'Receipts', 'Amount (₹)'],
        ...MODE_KEYS.map((k) => line(MODES[k].label, live.filter((d) => d.mode === k))),
        [],
        ...TYPE_KEYS.map((k) => line(`${TYPES[k].label} donations`, live.filter((d) => d.type === k))),
        [],
        line('Total', live),
        ['Void receipts', rows.length - live.length, ''],
      ],
    },
  ]);
}

export const exportDonors = (donors: Donor[]) =>
  save(`SAHYOG-donors-${todayISO()}.xlsx`, [{
    name: 'Donors', filter: true, widths: [28, 13, 14, 30, 46, 11, 16, 15], moneyCols: [6], dateCols: [7],
    rows: [
      ['Donor name', 'PAN', 'Mobile', 'Email', 'Address', 'Donations', 'Total (₹)', 'Last donation'],
      ...donors.map((d) => [d.name, d.pan, d.mobile, d.email, d.address, d.count, d.total, d.last ? excelDay(d.last) : '']),
    ],
  }]);
