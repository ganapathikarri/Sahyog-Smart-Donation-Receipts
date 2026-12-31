import { formatReceiptNo } from './receiptNumber';
import { toISO } from './format';
import type { Donation, DonationInput, DonationType, Organisation, PaymentMode } from './types';

/* Everything here is invented. PANs start with DEM, emails use example.com. */

export const DEFAULT_ORG: Organisation = {
  name: 'Sahyog Demo Foundation',
  address: '12 Sample Marg, Demo Nagar, New Delhi 110001',
  phone: '+91 90000 00000',
  email: 'accounts@sahyog.example.com',
  website: 'sahyog.example.com',
  pan: 'DEMTS0000S',
  reg80g: 'DEMO-80G-000000',
  footer: 'Thank you for your support. Please keep this receipt for your records.',
  signatoryName: 'Asha Demo',
  signatoryTitle: 'Honorary Treasurer',
  logo: null,
  signature: null,
  template: 'corporate',
};

const daysAgo = (n: number) => { const d = new Date(); d.setHours(11, 0, 0, 0); d.setDate(d.getDate() - n); return d; };

export function makeDonation(input: DonationInput, serial: number, createdAt: Date, template: Donation['template']): Donation {
  return {
    ...input,
    id: `r${serial}-${createdAt.getTime().toString(36)}`,
    serial,
    receiptNo: formatReceiptNo(input.mode, input.type, serial),
    status: 'ISSUED',
    createdAt: createdAt.toISOString(),
    template,
    printCount: 0,
  };
}

type Person = [name: string, address: string, pan: string, mobile: string, email: string];
const PEOPLE: Person[] = [
  ['Meera Kulkarni', '4 Lotus Residency, Kothrud, Pune 411038', 'DEMPK0001A', '9000000001', 'meera.kulkarni@example.com'],
  ['Arjun Nair', '27 Backwater Lane, Kadavanthra, Kochi 682020', 'DEMPN0002B', '9000000002', 'arjun.nair@example.com'],
  ['Farida Sheikh', '9 Charbagh Road, Hazratganj, Lucknow 226001', 'DEMPS0003C', '9000000003', 'farida.sheikh@example.com'],
  ['Trishul Components Pvt Ltd', 'Plot 88, Phase II, Peenya Industrial Area, Bengaluru 560058', 'DEMCT0004D', '9000000004', 'finance@trishul.example.com'],
  ['Harpreet Gill', '51 Model Town, Ludhiana 141002', 'DEMPG0005E', '9000000005', 'harpreet.gill@example.com'],
  ['Lakshmi Raghavan', '16 Temple Tank Street, Mylapore, Chennai 600004', 'DEMPR0006F', '9000000006', 'lakshmi.r@example.com'],
  ['Debashish Sen', '203 Lake Gardens, Kolkata 700045', 'DEMPS0007G', '9000000007', 'debashish.sen@example.com'],
  ['Ananya Reddy', '7-1-44 Ameerpet, Hyderabad 500016', 'DEMPR0008H', '9000000008', 'ananya.reddy@example.com'],
  ['Joshi Family Trust', '3 Law Garden Road, Ahmedabad 380006', 'DEMTJ0009J', '9000000009', 'trustees@joshi.example.com'],
  ['Rohan Dsouza', '12 Altinho Hill, Panaji 403001', '', '9000000010', ''],
];

const row = (p: number, amount: number, ago: number, mode: PaymentMode, type: DonationType, reference: string) => ({
  input: {
    donorName: PEOPLE[p][0], address: PEOPLE[p][1], pan: PEOPLE[p][2], mobile: PEOPLE[p][3], email: PEOPLE[p][4],
    amount, donationDate: toISO(daysAgo(ago)), mode, type, reference,
  } satisfies DonationInput,
  at: daysAgo(ago),
});

/** The four required seed receipts: AB-DN-0001, IB-DN-0002, CH-CP-0003, AB-CP-0004. */
export function seedDonations(): Donation[] {
  return [
    row(0, 25000, 128, 'AXIS', 'GENERAL', 'DEMOAXIS000101'),
    row(1, 11000, 93, 'IDFC', 'GENERAL', 'DEMOIDFC000102'),
    row(2, 2000, 47, 'CASH', 'CORPUS', 'CASH-VCH-003'),
    row(3, 51000, 12, 'AXIS', 'CORPUS', 'DEMOAXIS000104'),
  ].map((r, i) => makeDonation(r.input, i + 1, r.at, DEFAULT_ORG.template));
}

/** Optional extra history, added on request from Organisation settings. */
export function extraSamples(batch: number): DonationInput[] {
  const rows: [number, number, number, PaymentMode, DonationType][] = [
    [4, 5100, 149, 'AXIS', 'GENERAL'], [5, 15000, 141, 'IDFC', 'CORPUS'], [6, 7500, 133, 'AXIS', 'GENERAL'],
    [7, 1500, 121, 'CASH', 'GENERAL'], [8, 40000, 112, 'IDFC', 'CORPUS'], [0, 12500, 104, 'AXIS', 'GENERAL'],
    [9, 1000, 98, 'CASH', 'GENERAL'], [4, 21000, 86, 'IDFC', 'GENERAL'], [5, 9000, 79, 'AXIS', 'GENERAL'],
    [3, 35000, 71, 'AXIS', 'CORPUS'], [1, 11000, 63, 'IDFC', 'GENERAL'], [6, 2000, 56, 'CASH', 'GENERAL'],
    [7, 18000, 44, 'AXIS', 'GENERAL'], [8, 30000, 37, 'IDFC', 'CORPUS'], [2, 5000, 29, 'AXIS', 'GENERAL'],
    [0, 21000, 22, 'AXIS', 'GENERAL'], [9, 1100, 17, 'CASH', 'GENERAL'], [5, 25000, 9, 'IDFC', 'CORPUS'],
    [4, 7100, 5, 'AXIS', 'GENERAL'], [6, 16000, 2, 'IDFC', 'GENERAL'],
  ];
  return rows.map(([p, a, ago, m, t], i) =>
    row(p, a, ago, m, t, m === 'CASH' ? `CASH-VCH-${batch}${100 + i}` : `DEMO${m}${batch}${2000 + i}`).input);
}
