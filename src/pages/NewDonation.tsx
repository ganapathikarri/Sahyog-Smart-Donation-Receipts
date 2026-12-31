import { Eye, FileCheck2, RotateCcw, Save } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Paper } from '../components/actions';
import { ReceiptNumber } from '../components/ReceiptNumber';
import { attempt, toast } from '../components/toast';
import { Button, Card, Choice, Field, Modal, PageHeader, inputCls } from '../components/ui';
import { buildDonors, type Donor } from '../lib/donors';
import { amountInWords, money, todayISO } from '../lib/format';
import { issueReceipt, useStore } from '../lib/store';
import { MODES, MODE_KEYS, TYPES, TYPE_KEYS, type Donation, type DonationInput } from '../lib/types';
import { PAN, emptyForm, parseAmount, toInput, validateDonation, type DonationForm, type Errors } from '../lib/validate';
import { fromInput } from '../receipts/model';

const DRAFT = 'sahyog.demo.draft';
const readDraft = (): DonationForm => {
  try { return { ...emptyForm(), ...JSON.parse(localStorage.getItem(DRAFT) ?? '{}') }; } catch { return emptyForm(); }
};
export type Prefill = { from: Donation | Donor; full?: boolean };

function fromPrefill(p: Prefill): DonationForm {
  const x = p.from;
  const base = { ...emptyForm(), address: x.address, pan: x.pan, mobile: x.mobile, email: x.email };
  if ('receiptNo' in x) {
    const d = x as Donation;
    return p.full ? { ...base, donorName: d.donorName, amount: String(d.amount), donationDate: d.donationDate, mode: d.mode, type: d.type, reference: d.reference } : { ...base, donorName: d.donorName };
  }
  return { ...base, donorName: (x as Donor).name };
}

export default function NewDonation() {
  const { donations, lastSerial, org } = useStore();
  const loc = useLocation();
  const nav = useNavigate();
  const [f, setF] = useState<DonationForm>(() => { const p = (loc.state as { prefill?: Prefill } | null)?.prefill; return p ? fromPrefill(p) : readDraft(); });
  const [touched, setTouched] = useState<Partial<Record<keyof DonationForm, boolean>>>({});
  const [tried, setTried] = useState(false);
  const [suggest, setSuggest] = useState(false);
  const [preview, setPreview] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => { try { localStorage.setItem(DRAFT, JSON.stringify(f)); } catch { /* the draft is a convenience only */ } }, [f]);

  const all = useMemo(() => validateDonation(f, donations), [f, donations]);
  const errs: Errors<DonationForm> = {};
  for (const k of Object.keys(all) as (keyof DonationForm)[]) if (tried || touched[k]) errs[k] = all[k];
  const input: DonationInput = useMemo(() => toInput(f), [f]);
  const model = useMemo(() => fromInput(input, lastSerial + 1, org), [input, lastSerial, org]);

  const donors = useMemo(() => buildDonors(donations), [donations]);
  const q = f.donorName.trim().toLowerCase();
  const matches = suggest && q.length >= 2 ? donors.filter((d) => d.name.toLowerCase().includes(q) && !(d.name.toLowerCase() === q && d.mobile === f.mobile)).slice(0, 4) : [];

  const set = <K extends keyof DonationForm>(k: K, v: DonationForm[K]) => setF((x) => ({ ...x, [k]: v }));
  const bind = (k: 'donorName' | 'amount' | 'donationDate' | 'address' | 'pan' | 'mobile' | 'email' | 'reference') => ({
    value: f[k], onChange: (e: { target: { value: string } }) => set(k, e.target.value),
    onBlur: () => { if (f[k]) setTouched((t) => ({ ...t, [k]: true })); }, name: k,
  });
  const clear = () => { setF(emptyForm()); setTouched({}); setTried(false); };

  const save = (open: boolean) => attempt(() => {
    setTried(true);
    if (Object.keys(all).length) {
      toast('Check the highlighted fields.', true);
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const d = issueReceipt(input);
    try { localStorage.removeItem(DRAFT); } catch { /* nothing to clear */ }
    if (open) nav(`/studio/${d.id}`, { state: { issued: true } });
    else { toast(`Saved. Receipt ${d.receiptNo} issued for ${money(d.amount)}.`); clear(); window.scrollTo(0, 0); }
  });

  const amount = parseAmount(f.amount);
  const cashLimit = f.mode === 'CASH' && amount > 2000;

  return (
    <>
      <PageHeader title="New donation" note="The receipt preview fills in as you type." />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,430px)] 2xl:grid-cols-[minmax(0,1fr)_minmax(0,500px)]">
        <form ref={formRef} noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); save(true); }}>
          <Card bodyClass="divide-y divide-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 p-5">
              <ReceiptNumber mode={input.mode} type={input.type} serial={lastSerial + 1} />
              <p className="max-w-[34ch] text-[13px] leading-relaxed text-slate-500">The number is taken only when you save. Changing the bank or type changes the prefix, never the serial.</p>
            </div>

            <div className="grid gap-5 p-5 sm:grid-cols-2">
              <h2 className="text-lg font-semibold sm:col-span-2">Payment</h2>
              <Choice label="Payment mode" value={f.mode} onChange={(v) => set('mode', v)} error={errs.mode} options={MODE_KEYS.map((k) => ({ value: k, label: MODES[k].label.replace(' Bank', ''), code: MODES[k].code }))} />
              <Choice label="Donation type" value={f.type} onChange={(v) => set('type', v)} error={errs.type} options={TYPE_KEYS.map((k) => ({ value: k, label: TYPES[k].label, code: TYPES[k].code }))} />
              <Field label="Amount" error={errs.amount} hint={cashLimit
                ? <span className="font-medium text-amber-700">Cash above ₹2,000 does not qualify for the 80G deduction.</span>
                : amountInWords(amount) || 'In rupees'}>
                {(a) => <div className="relative"><span aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-500">₹</span><input {...a} {...bind('amount')} inputMode="decimal" placeholder="25,000" className={inputCls + ' pl-8 font-semibold tabular-nums'} /></div>}
              </Field>
              <Field label="Donation date" error={errs.donationDate}>{(a) => <input {...a} {...bind('donationDate')} type="date" max={todayISO()} className={inputCls} />}</Field>
              <Field label="Transaction reference" optional={f.mode === 'CASH'} error={errs.reference} hint={f.mode === 'CASH' ? 'Cash voucher number, if there is one' : 'UTR or bank reference number'} className="sm:col-span-2">
                {(a) => <input {...a} {...bind('reference')} autoComplete="off" placeholder={f.mode === 'CASH' ? 'CASH-VCH-005' : 'DEMOAXIS000105'} className={inputCls + ' uppercase placeholder:normal-case'} />}
              </Field>
            </div>

            <div className="grid gap-5 p-5 sm:grid-cols-2">
              <h2 className="text-lg font-semibold sm:col-span-2">Donor</h2>
              <div className="relative sm:col-span-2" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setSuggest(false); }}>
                <Field label="Donor name" error={errs.donorName} hint="Start typing to find a past donor">
                  {(a) => <input {...a} {...bind('donorName')} autoComplete="off" maxLength={80} placeholder="Full name or company" onFocus={() => setSuggest(true)} className={inputCls} />}
                </Field>
                {matches.length > 0 && (
                  <ul aria-label="Past donors" className="absolute top-[76px] z-10 w-full overflow-hidden rounded-md border border-slate-300 bg-white shadow-lg">
                    {matches.map((d) => (
                      <li key={d.key}>
                        <button type="button" className="flex w-full items-baseline justify-between gap-3 px-3 py-2.5 text-left hover:bg-teal-50 focus-visible:bg-teal-50"
                          onClick={() => { setF((x) => ({ ...x, donorName: d.name, address: d.address, pan: d.pan, mobile: d.mobile, email: d.email })); setSuggest(false); }}>
                          <span className="truncate text-sm font-semibold">{d.name}</span><span className="text-[13px] whitespace-nowrap text-slate-500">{d.pan || d.mobile}, {money(d.total)} given</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Field label="PAN" optional error={errs.pan} hint={!f.pan ? 'Without a PAN, the receipt shows no 80G details' : PAN.test(input.pan) ? <span className="font-medium text-green-700">Format is valid. Not checked with the tax department.</span> : 'Example: ABCPK1234F'}>
                {(a) => <input {...a} {...bind('pan')} maxLength={10} autoComplete="off" placeholder="ABCPK1234F" className={inputCls + ' uppercase placeholder:normal-case'} />}
              </Field>
              <Field label="Mobile" error={errs.mobile}>{(a) => <input {...a} {...bind('mobile')} type="tel" inputMode="tel" maxLength={16} autoComplete="off" placeholder="90000 00005" className={inputCls} />}</Field>
              <Field label="Email" optional error={errs.email} className="sm:col-span-2">{(a) => <input {...a} {...bind('email')} type="email" autoComplete="off" maxLength={80} placeholder="name@example.com" className={inputCls} />}</Field>
              <Field label="Address" error={errs.address} className="sm:col-span-2">{(a) => <textarea {...a} {...bind('address')} rows={2} maxLength={180} placeholder="House, street, area, city and PIN code" className={inputCls + ' h-auto py-2.5'} />}</Field>
            </div>

            <div className="flex flex-wrap gap-2 p-5">
              <Button type="submit" variant="primary" icon={FileCheck2} className="max-sm:w-full">Generate receipt</Button>
              <Button variant="outline" icon={Save} className="max-sm:w-full" onClick={() => save(false)}>Save donation</Button>
              <Button variant="outline" icon={Eye} className="max-sm:flex-1" onClick={() => setPreview(true)}>Preview receipt</Button>
              <Button icon={RotateCcw} className="max-sm:flex-1 sm:ml-auto" onClick={() => { clear(); toast('Form cleared.'); }}>Clear</Button>
              <p className="w-full pt-1 text-[13px] text-slate-500">Both buttons issue the number. “Generate receipt” opens the receipt; “Save donation” clears the form for the next entry.</p>
            </div>
          </Card>
        </form>

        <div className="sticky top-28 hidden xl:block">
          <Paper model={model} template={org.template} className="mx-auto w-[min(100%,calc((100dvh-9.5rem)*0.707))]" />
        </div>
      </div>
      {preview && (
        <Modal wide title="Receipt preview" onClose={() => setPreview(false)} footer={<><Button onClick={() => setPreview(false)}>Back to form</Button><Button variant="primary" icon={FileCheck2} onClick={() => { setPreview(false); save(true); }}>Generate receipt</Button></>}>
          <div className="bg-slate-200 p-4 sm:p-6"><Paper model={model} template={org.template} /></div>
        </Modal>
      )}
    </>
  );
}
