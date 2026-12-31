import { Check, DatabaseZap, ImageUp, RotateCcw, Save, Trash2, Undo2 } from 'lucide-react';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Paper } from '../components/actions';
import { attempt, toast } from '../components/toast';
import { Button, Card, DemoTag, Field, Modal, PageHeader, cx, inputCls } from '../components/ui';
import { todayISO } from '../lib/format';
import { readImage } from '../lib/image';
import { formatSerial } from '../lib/receiptNumber';
import { addSamples, getStore, resetDemo, saveOrg, useStore } from '../lib/store';
import type { Organisation, StoredImage } from '../lib/types';
import { validateOrg } from '../lib/validate';
import { fromInput, toModel } from '../receipts/model';
import { ReceiptSvg } from '../receipts/ReceiptSvg';
import { TEMPLATES } from '../receipts/templates';

function Upload({ label, hint, value, onChange }: { label: string; hint: string; value: StoredImage | null; onChange: (v: StoredImage | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState('');
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold text-slate-800">{label}</p>
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-300 bg-white p-2">
          {value ? <img src={value.dataUrl} alt={`Current ${label.toLowerCase()}`} className="max-h-full max-w-full object-contain" /> : <span className="text-[13px] text-slate-500">None yet</span>}
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            <Button small icon={ImageUp} onClick={() => ref.current?.click()}>{value ? 'Replace' : 'Upload'}</Button>
            {value && <Button small icon={Trash2} onClick={() => onChange(null)}>Remove</Button>}
          </div>
          <p className={cx('mt-1.5 text-[13px]', err ? 'font-medium text-red-700' : 'text-slate-500')}>{err || hint}</p>
        </div>
      </div>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label={`${label} file`} onChange={async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try { onChange(await readImage(file)); setErr(''); } catch (x) { setErr(x instanceof Error ? x.message : 'That image could not be used.'); }
      }} />
    </div>
  );
}

export default function Settings() {
  const { org, donations, lastSerial } = useStore();
  const [f, setF] = useState<Organisation>(org);
  const [tried, setTried] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const errs = tried ? validateOrg(f) : {};
  const dirty = JSON.stringify(f) !== JSON.stringify(org);
  const sample = donations.findLast((d) => d.status === 'ISSUED');
  const model = useMemo(() => sample ? toModel(sample, f) : fromInput({ donorName: '', amount: 25000, donationDate: todayISO(), address: '', pan: '', mobile: '', email: '', mode: 'AXIS', type: 'GENERAL', reference: '' }, lastSerial + 1, f), [sample, f, lastSerial]);

  const set = <K extends keyof Organisation>(k: K, v: Organisation[K]) => setF((x) => ({ ...x, [k]: v }));
  const text = (k: 'name' | 'phone' | 'email' | 'website' | 'signatoryName' | 'signatoryTitle' | 'pan' | 'reg80g', max = 80) => ({
    value: f[k], maxLength: max, className: inputCls, onChange: (e: { target: { value: string } }) => set(k, k === 'pan' ? e.target.value.toUpperCase() : e.target.value),
  });
  const save = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(validateOrg(f)).length) {
      toast('Check the highlighted fields.', true);
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const clean = { ...f, name: f.name.trim(), address: f.address.trim().replace(/\s+/g, ' '), phone: f.phone.trim(), email: f.email.trim(), website: f.website.trim(), signatoryName: f.signatoryName.trim(), signatoryTitle: f.signatoryTitle.trim(), footer: f.footer.trim().replace(/\s+/g, ' '), reg80g: f.reg80g.trim() };
    attempt(() => { saveOrg(clean); setF(clean); toast('Settings saved. Receipts now use these details.'); });
  };

  return (
    <>
      <PageHeader title="Organisation settings" note="These details appear on every receipt, including ones already issued." />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,430px)]">
        <div className="space-y-6">
          <form ref={formRef} noValidate onSubmit={save}>
            <Card bodyClass="divide-y divide-slate-200">
              <div className="grid gap-5 p-5 sm:grid-cols-2">
                <h2 className="text-lg font-semibold sm:col-span-2">Organisation</h2>
                <Field label="Organisation name" error={errs.name} className="sm:col-span-2">{(a) => <input {...a} {...text('name')} />}</Field>
                <Field label="Address" error={errs.address} className="sm:col-span-2">{(a) => <textarea {...a} rows={2} maxLength={160} className={inputCls + ' h-auto py-2.5'} value={f.address} onChange={(e) => set('address', e.target.value)} />}</Field>
                <Upload label="Logo" hint="PNG, JPG or WebP, up to 5 MB" value={f.logo} onChange={(v) => set('logo', v)} />
              </div>
              <div className="grid gap-5 p-5 sm:grid-cols-3">
                <h2 className="text-lg font-semibold sm:col-span-3">Contact</h2>
                <Field label="Phone" error={errs.phone}>{(a) => <input {...a} {...text('phone', 18)} type="tel" />}</Field>
                <Field label="Email" error={errs.email}>{(a) => <input {...a} {...text('email', 60)} type="email" />}</Field>
                <Field label="Website" optional error={errs.website}>{(a) => <input {...a} {...text('website', 60)} />}</Field>
              </div>
              <div className="grid gap-5 p-5 sm:grid-cols-2">
                <div className="sm:col-span-2"><h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">Tax registration <DemoTag /></h2><p className="text-[13px] text-slate-500">Nothing here is checked with the tax department. Receipts always mark it as unverified.</p></div>
                <Field label="Organisation PAN" optional error={errs.pan}>{(a) => <input {...a} {...text('pan', 10)} />}</Field>
                <Field label="80G approval number" optional error={errs.reg80g}>{(a) => <input {...a} {...text('reg80g', 30)} />}</Field>
              </div>
              <div className="grid gap-5 p-5 sm:grid-cols-2">
                <h2 className="text-lg font-semibold sm:col-span-2">Signatory and footer</h2>
                <Field label="Signatory name" error={errs.signatoryName}>{(a) => <input {...a} {...text('signatoryName', 50)} />}</Field>
                <Field label="Designation" error={errs.signatoryTitle}>{(a) => <input {...a} {...text('signatoryTitle', 50)} />}</Field>
                <Upload label="Signature image" hint="Optional. Without it, receipts have a line to sign on." value={f.signature} onChange={(v) => set('signature', v)} />
                <Field label="Receipt footer" optional error={errs.footer} className="sm:col-span-2">{(a) => <textarea {...a} rows={2} maxLength={140} className={inputCls + ' h-auto py-2.5'} value={f.footer} onChange={(e) => set('footer', e.target.value)} />}</Field>
              </div>
              <div className="p-5">
                <h2 className="text-lg font-semibold">Default receipt design</h2>
                <p className="text-[13px] text-slate-500">Used for new receipts. Issued receipts keep the design they have.</p>
                <div role="radiogroup" aria-label="Default receipt design" className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-5">
                  {TEMPLATES.map((t) => {
                    const on = f.template === t.id;
                    return (
                      <button key={t.id} type="button" role="radio" aria-checked={on} onClick={() => set('template', t.id)} className="group text-left">
                        <span className={cx('relative block overflow-hidden rounded-sm border-2 transition-colors', on ? 'border-teal-600' : 'border-slate-200 group-hover:border-slate-400')}>
                          <ReceiptSvg model={model} template={t.id} className="block w-full" label={`${t.name} design`} />
                          {on && <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-teal-600 text-white"><Check size={13} aria-hidden /></span>}
                        </span>
                        <span className={cx('mt-1 block text-[13px]', on ? 'font-semibold' : 'text-slate-600')}>{t.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className={cx('flex flex-wrap items-center gap-2 rounded-b-lg border-t border-slate-200 bg-white px-5 py-3 sm:py-4', dirty && 'sticky bottom-0')}>
                <Button type="submit" variant="primary" icon={Save} disabled={!dirty}>Save settings</Button>
                <Button icon={Undo2} disabled={!dirty} onClick={() => { setF(org); setTried(false); }}>Discard changes</Button>
                {dirty && <span className="text-[13px] text-slate-500">Unsaved changes</span>}
              </div>
            </Card>
          </form>

          <Card title="Demo data" note="Kept in this browser’s localStorage. Nothing is sent anywhere.">
            <p className="max-w-[70ch] text-sm leading-relaxed text-slate-600">
              {donations.length} receipts stored, next serial {formatSerial(lastSerial + 1)}. The counter only protects this one browser. For real use with several people, the serial must be allocated by a server inside a database transaction.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" icon={DatabaseZap} onClick={() => attempt(() => { const n = addSamples(); toast(`Added ${n} sample donations.`); })}>Add 20 sample donations</Button>
              <Button icon={RotateCcw} onClick={() => setConfirm(true)}>Reset demo</Button>
            </div>
          </Card>
        </div>
        <div className="sticky top-28 hidden xl:block"><Paper model={model} template={f.template} className="mx-auto w-[min(100%,calc((100dvh-9.5rem)*0.707))]" /></div>
      </div>
      {confirm && (
        <Modal title="Reset the demo?" onClose={() => setConfirm(false)} footer={<><Button onClick={() => setConfirm(false)}>Keep my data</Button>
          <Button variant="danger" onClick={() => attempt(() => { resetDemo(); try { localStorage.removeItem('sahyog.demo.draft'); } catch { /* nothing to clear */ } setF(getStore().org); setTried(false); setConfirm(false); toast('Demo reset. The next serial is 0005.'); })}>Reset demo</Button></>}>
          <p className="p-5 text-sm leading-relaxed text-slate-600">This removes every donation and setting you added, brings back the four starting receipts and sets the next serial to 0005.</p>
        </Modal>
      )}
    </>
  );
}
