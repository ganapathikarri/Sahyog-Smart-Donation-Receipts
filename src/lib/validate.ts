import metrics from '../receipts/fontMetrics.json';
import { todayISO } from './format';
import type { Donation, DonationInput, DonationType, Organisation, PaymentMode } from './types';

export interface DonationForm {
  donorName: string; amount: string; donationDate: string; address: string; pan: string;
  mobile: string; email: string; mode: PaymentMode | ''; type: DonationType | ''; reference: string;
}
export type Errors<T> = Partial<Record<keyof T, string>>;

export const emptyForm = (): DonationForm => ({
  donorName: '', amount: '', donationDate: todayISO(), address: '', pan: '', mobile: '', email: '', mode: 'AXIS', type: 'GENERAL', reference: '',
});

const GLYPHS = metrics.sans as Record<string, number>;
export const printable = (s: string) => [...s].every((c) => c in GLYPHS || c === '\n');
const SCRIPT = 'Use English letters. The demo receipt fonts cannot print other scripts yet.';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** 4th letter is the holder type: P person, C company, H HUF, F firm, T trust and so on. */
export const PAN = /^[A-Z]{3}[ABCFGHJLPT][A-Z]\d{4}[A-Z]$/;

export const cleanMobile = (s: string) => {
  const d = s.replace(/\D/g, '');
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d;
};
export const parseAmount = (s: string) => Number(s.replace(/[,\s₹]/g, ''));
const squash = (s: string) => s.trim().replace(/\s+/g, ' ');

export function toInput(f: DonationForm): DonationInput {
  return {
    donorName: squash(f.donorName), amount: parseAmount(f.amount) || 0, donationDate: f.donationDate, address: squash(f.address),
    pan: f.pan.trim().toUpperCase(), mobile: cleanMobile(f.mobile), email: f.email.trim(),
    mode: f.mode || 'AXIS', type: f.type || 'GENERAL', reference: f.reference.trim().toUpperCase(),
  };
}

export function validateDonation(f: DonationForm, existing: Donation[]): Errors<DonationForm> {
  const e: Errors<DonationForm> = {};
  const v = toInput(f);
  if (!v.donorName) e.donorName = 'Enter the donor name.';
  else if (!printable(v.donorName)) e.donorName = SCRIPT;
  else if (v.donorName.length < 2 || !/\p{L}/u.test(v.donorName)) e.donorName = 'Enter the full donor name.';

  const raw = f.amount.replace(/[,\s₹]/g, '');
  if (!raw) e.amount = 'Enter the amount.';
  else if (!/^\d+(\.\d{1,2})?$/.test(raw)) e.amount = 'Use numbers only, with up to 2 decimals.';
  else if (v.amount < 1) e.amount = 'The amount must be at least ₹1.';
  else if (v.amount > 999999999) e.amount = 'The amount must be below ₹100 crore.';

  if (!f.donationDate) e.donationDate = 'Choose the donation date.';
  else if (f.donationDate > todayISO()) e.donationDate = 'The donation date cannot be in the future.';
  else if (f.donationDate < '2000-01-01') e.donationDate = 'Choose a date after 1 Jan 2000.';

  if (!v.address) e.address = 'Enter the postal address.';
  else if (!printable(v.address)) e.address = SCRIPT;
  else if (v.address.length < 10) e.address = 'Enter the full address, including city and PIN code.';

  if (v.pan && !PAN.test(v.pan)) e.pan = 'A PAN looks like ABCPK1234F: 5 letters, 4 digits, 1 letter.';

  if (!v.mobile) e.mobile = 'Enter the mobile number.';
  else if (!/^[6-9]\d{9}$/.test(v.mobile)) e.mobile = 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.';

  if (v.email && (!EMAIL.test(v.email) || !printable(v.email))) e.email = 'Enter a valid email, such as name@example.com.';
  if (!f.mode) e.mode = 'Choose a payment mode.';
  if (!f.type) e.type = 'Choose a donation type.';

  if (!v.reference) { if (v.mode !== 'CASH') e.reference = 'Enter the bank transaction reference (UTR).'; }
  else if (!/^[A-Z0-9][A-Z0-9/-]{3,29}$/.test(v.reference)) e.reference = 'Use 4 to 30 letters, numbers, hyphens or slashes.';
  else {
    const dup = existing.find((d) => d.status === 'ISSUED' && d.reference === v.reference);
    if (dup) e.reference = `This reference is already on receipt ${dup.receiptNo}.`;
  }
  return e;
}

export function validateOrg(o: Organisation): Errors<Organisation> {
  const e: Errors<Organisation> = {};
  const need: [keyof Organisation, string][] = [
    ['name', 'Enter the organisation name.'], ['address', 'Enter the organisation address.'], ['phone', 'Enter a contact number.'],
    ['signatoryName', 'Enter the signatory name.'], ['signatoryTitle', 'Enter the signatory designation.'],
  ];
  for (const [k, msg] of need) if (!String(o[k]).trim()) e[k] = msg;
  for (const k of ['name', 'address', 'phone', 'email', 'website', 'reg80g', 'footer', 'signatoryName', 'signatoryTitle'] as const)
    if (!printable(o[k])) e[k] = SCRIPT;
  if (!/^[+\d][\d\s-]{7,17}$/.test(o.phone.trim()) && !e.phone) e.phone = 'Enter a valid phone number.';
  if (!EMAIL.test(o.email.trim())) e.email = 'Enter a valid email, such as name@example.com.';
  if (o.pan && !PAN.test(o.pan)) e.pan = 'A PAN looks like ABCTK1234F: 5 letters, 4 digits, 1 letter.';
  return e;
}
