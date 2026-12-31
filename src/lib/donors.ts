import type { Donation } from './types';

export interface Donor {
  key: string; name: string; pan: string; mobile: string; email: string; address: string;
  donations: Donation[]; total: number; count: number; last: string;
}

/** Donors are derived from receipts: matched by PAN, or by mobile number when there is no PAN. */
export const donorKey = (d: Pick<Donation, 'pan' | 'mobile'>) => d.pan || `M${d.mobile}`;

export function buildDonors(donations: Donation[]): Donor[] {
  const map = new Map<string, Donor>();
  for (const d of [...donations].sort((a, b) => a.serial - b.serial)) {
    const key = donorKey(d);
    const x = map.get(key) ?? { key, name: '', pan: '', mobile: '', email: '', address: '', donations: [], total: 0, count: 0, last: '' };
    // The newest receipt holds the most recent contact details.
    Object.assign(x, { name: d.donorName, pan: d.pan, mobile: d.mobile, email: d.email || x.email, address: d.address });
    x.donations.push(d);
    if (d.status === 'ISSUED') { x.total += d.amount; x.count++; if (d.donationDate > x.last) x.last = d.donationDate; }
    map.set(key, x);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}
