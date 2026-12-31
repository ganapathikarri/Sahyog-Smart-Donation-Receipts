export type PaymentMode = 'AXIS' | 'IDFC' | 'CASH';
export type DonationType = 'GENERAL' | 'CORPUS';
export type TemplateId = 'corporate' | 'ledger' | 'certificate' | 'panel' | 'counterfoil';

export interface DonationInput {
  donorName: string;
  amount: number;
  donationDate: string; // yyyy-mm-dd
  address: string;
  pan: string;
  mobile: string;
  email: string;
  mode: PaymentMode;
  type: DonationType;
  reference: string;
}

export interface Donation extends DonationInput {
  id: string;
  serial: number;
  receiptNo: string;
  status: 'ISSUED' | 'VOID';
  voidReason?: string;
  voidedAt?: string;
  createdAt: string;
  template: TemplateId;
  printCount: number;
  lastPrintedAt?: string;
}

export interface StoredImage { dataUrl: string; w: number; h: number }

export interface Organisation {
  name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  pan: string;
  reg80g: string;
  footer: string;
  signatoryName: string;
  signatoryTitle: string;
  logo: StoredImage | null;
  signature: StoredImage | null;
  template: TemplateId;
}

export const MODES: Record<PaymentMode, { code: string; label: string }> = {
  AXIS: { code: 'AB', label: 'Axis Bank' },
  IDFC: { code: 'IB', label: 'IDFC Bank' },
  CASH: { code: 'CH', label: 'Cash' },
};

export const TYPES: Record<DonationType, { code: string; label: string }> = {
  GENERAL: { code: 'DN', label: 'General' },
  CORPUS: { code: 'CP', label: 'Corpus' },
};

export const MODE_KEYS = Object.keys(MODES) as PaymentMode[];
export const TYPE_KEYS = Object.keys(TYPES) as DonationType[];
