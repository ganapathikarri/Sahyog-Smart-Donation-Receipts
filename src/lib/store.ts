import { useSyncExternalStore } from 'react';
import { DEFAULT_ORG, extraSamples, makeDonation, seedDonations } from './seed';
import type { Donation, DonationInput, Organisation, TemplateId } from './types';

/**
 * BROWSER-ONLY DEMO STORE. NOT PRODUCTION CONCURRENCY PROTECTION.
 *
 * All records and the serial counter live in this browser's localStorage. Two people on
 * two computers would each get their own 0005. A real deployment must allocate the serial
 * on a server, inside a database transaction (a locked counter row or a sequence) with a
 * UNIQUE constraint on it.
 */
const KEY = 'sahyog.demo.v1';

interface State {
  version: 1;
  /** Highest serial ever issued. Only goes up; voiding a receipt never lowers it. */
  lastSerial: number;
  donations: Donation[];
  org: Organisation;
  signedIn: boolean;
}

const fresh = (): State => ({ version: 1, lastSerial: 4, donations: seedDonations(), org: { ...DEFAULT_ORG }, signedIn: false });

function read(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s.version === 1 && Array.isArray(s.donations) && Number.isInteger(s.lastSerial)) {
        const highest = s.donations.reduce((m, d) => Math.max(m, d.serial), 0);
        return { ...s, org: { ...DEFAULT_ORG, ...s.org }, lastSerial: Math.max(s.lastSerial, highest) };
      }
    }
  } catch { /* unreadable or blocked storage: start from the seed data */ }
  return state ?? fresh();
}

let state: State | undefined;
const listeners = new Set<() => void>();
const get = () => (state ??= read());

export class StorageError extends Error {}

function commit(next: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    throw new StorageError('This browser could not save the change. Its storage may be full or turned off.');
  }
  state = next;
  listeners.forEach((l) => l());
}

window.addEventListener('storage', (e) => {
  if (e.key === KEY || e.key === null) { state = undefined; state = read(); listeners.forEach((l) => l()); }
});

/** Re-reads storage first, so another tab of this same browser can't hand out the same serial. */
const update = (fn: (s: State) => State) => commit(fn(read()));

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getStore = get;
export const useStore = () => useSyncExternalStore(subscribe, get);

if (!localStorageHasData()) { try { commit(get()); } catch { /* the first save will report it */ } }
function localStorageHasData() { try { return localStorage.getItem(KEY) !== null; } catch { return false; } }

export function issueReceipt(input: DonationInput): Donation {
  let made!: Donation;
  update((s) => {
    const serial = s.lastSerial + 1; // one global sequence, whatever the bank or category
    made = makeDonation(input, serial, new Date(), s.org.template);
    return { ...s, lastSerial: serial, donations: [...s.donations, made] };
  });
  return made;
}

const patch = (id: string, change: (d: Donation) => Partial<Donation>) =>
  update((s) => ({ ...s, donations: s.donations.map((d) => (d.id === id ? { ...d, ...change(d) } : d)) }));

/** "Delete" and "cancel" both land here: the record stays, marked VOID, and its serial is never reused. */
export const voidReceipt = (id: string, reason: string) =>
  patch(id, (d) => (d.status === 'VOID' ? {} : { status: 'VOID', voidReason: reason, voidedAt: new Date().toISOString() }));

export const setReceiptTemplate = (id: string, template: TemplateId) => patch(id, () => ({ template }));
export const recordPrint = (id: string) => patch(id, (d) => ({ printCount: d.printCount + 1, lastPrintedAt: new Date().toISOString() }));
export const saveOrg = (org: Organisation) => update((s) => ({ ...s, org }));
export const signIn = () => update((s) => ({ ...s, signedIn: true }));
export const signOut = () => update((s) => ({ ...s, signedIn: false }));
export const resetDemo = () => commit({ ...fresh(), signedIn: true });

export function addSamples(): number {
  let n = 0;
  update((s) => {
    const inputs = extraSamples(s.lastSerial);
    n = inputs.length;
    const added = inputs.map((input, i) => makeDonation(input, s.lastSerial + 1 + i, new Date(), s.org.template));
    return { ...s, lastSerial: s.lastSerial + n, donations: [...s.donations, ...added] };
  });
  return n;
}
