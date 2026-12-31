import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { recordPrint, useStore, voidReceipt } from '../lib/store';
import type { Donation, Organisation } from '../lib/types';
import { toModel, type Copy } from '../receipts/model';
import { ReceiptSvg } from '../receipts/ReceiptSvg';
import { attempt, toast } from './toast';
import { Button, Field, Modal, cx, inputCls } from './ui';

/* ---------- PDF ---------- */

export const getPdf = (d: Donation, org: Organisation) => attempt(async () => {
  const { downloadPdf } = await import('../receipts/pdf');
  toast(`Downloaded ${await downloadPdf(d, org)}`);
}, 'The PDF could not be made. Check the logo image in Organisation settings and try again.');

/* ---------- print ---------- */

let job: { d: Donation; copy: Copy } | null = null;
const subs = new Set<() => void>();
const setJob = (j: typeof job) => { job = j; subs.forEach((s) => s()); };

/** First print is the original. Every later one is stamped as a numbered duplicate. */
export function printReceipt(d: Donation) {
  setJob({ d, copy: d.printCount === 0 ? { kind: 'original' } : { kind: 'reprint', n: d.printCount } });
}
export const printLabel = (d: Donation) => (d.printCount === 0 ? 'Print' : 'Reprint');

export function PrintHost() {
  const { org } = useStore();
  const j = useSyncExternalStore((s) => { subs.add(s); return () => { subs.delete(s); }; }, () => job);
  useEffect(() => {
    if (!j) return;
    let live = true;
    const title = document.title;
    const done = () => { document.title = title; window.removeEventListener('afterprint', done); setJob(null); };
    (async () => {
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll<SVGImageElement>('#print-root image')].map((im) => { const i = new Image(); i.src = im.href.baseVal; return i.decode().catch(() => {}); }));
      if (!live) return;
      document.title = j.d.receiptNo;
      window.addEventListener('afterprint', done);
      window.print();
      await attempt(() => recordPrint(j.d.id));
    })();
    return () => { live = false; };
  }, [j]);
  if (!j) return null;
  return createPortal(<ReceiptSvg model={toModel(j.d, org, j.copy)} template={j.d.template} />, document.getElementById('print-root')!);
}

/* ---------- void ---------- */

const REASONS = ['Entered by mistake', 'Payment failed or returned', 'Wrong donor details', 'Wrong amount', 'Other'];

export function VoidDialog({ d, onClose, onReissue }: { d: Donation; onClose: () => void; onReissue?: (d: Donation) => void }) {
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');
  const [again, setAgain] = useState(false);
  const [err, setErr] = useState('');
  const go = () => attempt(() => {
    const text = reason === 'Other' ? other.trim().replace(/\s+/g, ' ') : reason;
    if (text.length < 3) { setErr(reason === 'Other' ? 'Describe the reason.' : 'Choose a reason.'); return; }
    voidReceipt(d.id, text);
    toast(`${d.receiptNo} is now void. Its serial will not be reused.`);
    onClose();
    if (again) onReissue?.(d);
  });
  return (
    <Modal title={`Void receipt ${d.receiptNo}`} onClose={onClose} footer={<><Button onClick={onClose}>Keep receipt</Button><Button variant="danger" onClick={go}>Void receipt</Button></>}>
      <div className="space-y-4 p-5">
        <p className="text-sm text-slate-600">The record for {d.donorName} stays on file, marked VOID, and is left out of all totals. Serial {String(d.serial).padStart(4, '0')} is never used again. This cannot be undone.</p>
        <Field label="Reason" error={err}>
          {(a) => (
            <select {...a} className={inputCls} value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }}>
              <option value="">Choose a reason</option>
              {REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          )}
        </Field>
        {reason === 'Other' && <Field label="Describe the reason">{(a) => <input {...a} className={inputCls} maxLength={60} value={other} onChange={(e) => { setOther(e.target.value); setErr(''); }} />}</Field>}
        {onReissue && (
          <label className="flex items-start gap-2.5 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-teal-600" checked={again} onChange={(e) => setAgain(e.target.checked)} />
            <span>Copy the details to a new donation, so I can correct them and issue a new receipt</span>
          </label>
        )}
      </div>
    </Modal>
  );
}

/* ---------- on-screen paper ---------- */

export const Paper = ({ className, ...p }: Parameters<typeof ReceiptSvg>[0]) => <div className={cx('paper', className)}><ReceiptSvg {...p} className="block h-auto w-full" /></div>;
