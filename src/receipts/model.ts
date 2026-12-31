import { amountInWords, fmtDate, moneyExact } from '../lib/format';
import { formatReceiptNo, formatSerial } from '../lib/receiptNumber';
import { MODES, TYPES, type Donation, type DonationInput, type Organisation } from '../lib/types';

export type Copy = { kind: 'original' } | { kind: 'reprint'; n: number } | { kind: 'preview' };

export interface ReceiptModel {
  no: string; codes: [string, string, string];
  name: string; address: string; pan: string; mobile: string; email: string;
  amount: string; words: string; date: string; issued: string;
  mode: string; type: string; corpus: boolean; reference: string;
  copy: string; preview: boolean; voided: boolean; voidNote: string;
  tax: string; org: Organisation;
}

const NEW_ACT = '2026-04-01';
const EMPTY = '–';

function taxText(d: DonationInput, org: Organisation) {
  if (!d.pan) return 'No PAN was given for this donation, so no 80G details are shown.';
  const law = d.donationDate >= NEW_ACT
    ? 'Section 80G of the 1961 Act corresponds to section 133 of the Income-tax Act, 2025.'
    : 'Section 80G, Income-tax Act, 1961.';
  const cash = d.mode === 'CASH' && d.amount > 2000 ? ' Cash donations above ₹2,000 do not qualify for the deduction.' : '';
  return `80G approval no. ${org.reg80g || EMPTY} is sample text and has not been verified. ${law}${cash}`;
}

export function toModel(d: Donation, org: Organisation, copy: Copy = { kind: 'original' }): ReceiptModel {
  const base = fromInput(d, d.serial, org);
  return {
    ...base,
    issued: fmtDate(d.createdAt),
    preview: false,
    copy: copy.kind === 'reprint' ? `Duplicate copy, reprint ${copy.n}, ${fmtDate(new Date().toISOString())}` : d.status === 'VOID' ? 'Void, not valid' : 'Original for donor',
    voided: d.status === 'VOID',
    voidNote: d.status === 'VOID' ? `Voided on ${fmtDate(d.voidedAt ?? d.createdAt)}. Reason: ${d.voidReason ?? 'not recorded'}.` : '',
  };
}

export function fromInput(d: DonationInput, serial: number, org: Organisation): ReceiptModel {
  const no = formatReceiptNo(d.mode, d.type, serial);
  return {
    no, codes: [MODES[d.mode].code, TYPES[d.type].code, formatSerial(serial)],
    name: d.donorName || 'Donor name', address: d.address || 'Donor address',
    pan: d.pan || 'Not given', mobile: d.mobile ? `+91 ${d.mobile.slice(0, 5)} ${d.mobile.slice(5)}`.trim() : EMPTY, email: d.email || EMPTY,
    amount: moneyExact(d.amount || 0), words: amountInWords(d.amount) || EMPTY,
    date: fmtDate(d.donationDate) || EMPTY, issued: 'Not issued yet',
    mode: MODES[d.mode].label, type: `${TYPES[d.type].label} donation`, corpus: d.type === 'CORPUS', reference: d.reference || EMPTY,
    copy: 'Preview only, number not issued yet', preview: true, voided: false, voidNote: '',
    tax: taxText(d, org), org,
  };
}
