import { ArrowDown, ArrowUp, Ban, Download, Eye, FileSpreadsheet, Palette, Printer, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Paper, VoidDialog, getPdf, printLabel, printReceipt } from '../components/actions';
import { attempt, toast } from '../components/toast';
import { Button, Card, Empty, Field, IconButton, Modal, PageHeader, StatusPill, TypePill, cx, inputCls } from '../components/ui';
import { exportReceipts } from '../lib/excel';
import { fmtDate, money } from '../lib/format';
import { useStore } from '../lib/store';
import { MODES, MODE_KEYS, TYPES, TYPE_KEYS, type Donation } from '../lib/types';
import { toModel } from '../receipts/model';

const NONE = { by: 'all', q: '', from: '', to: '', mode: '', type: '', status: '' };
const BY: Record<string, [string, string, (d: Donation) => string]> = {
  all: ['Everything', 'Receipt number, donor or PAN', (d) => `${d.receiptNo}\n${d.donorName}\n${d.pan}`],
  no: ['Receipt number', 'For example AB-DN-0001 or 0001', (d) => d.receiptNo],
  name: ['Donor name', 'For example Meera', (d) => d.donorName],
  pan: ['PAN', 'For example DEMPK0001A', (d) => d.pan],
};
type SortKey = 'serial' | 'donationDate' | 'donorName' | 'amount';
const PAGE = 12;

export default function Receipts() {
  const { donations, org } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState(NONE);
  const [sort, setSort] = useState<{ k: SortKey; up: boolean }>({ k: 'serial', up: false });
  const [page, setPage] = useState(0);
  const [viewId, setView] = useState<string | null>(null);
  const [voidId, setVoid] = useState<string | null>(null);
  const view = donations.find((d) => d.id === viewId);
  const voiding = donations.find((d) => d.id === voidId);
  const set = (k: keyof typeof NONE, v: string) => { setF((x) => ({ ...x, [k]: v })); setPage(0); };
  const badRange = f.from && f.to && f.from > f.to;

  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return donations.filter((d) =>
      (!q || BY[f.by][2](d).toLowerCase().includes(q)) && (!f.from || d.donationDate >= f.from) && (!f.to || d.donationDate <= f.to)
      && (!f.mode || d.mode === f.mode) && (!f.type || d.type === f.type) && (!f.status || d.status === f.status),
    ).sort((a, b) => {
      const x = a[sort.k], y = b[sort.k];
      const c = typeof x === 'number' ? x - (y as number) : String(x).localeCompare(String(y));
      return (sort.up ? c : -c) || b.serial - a.serial;
    });
  }, [donations, f, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE)), at = Math.min(page, pages - 1);
  const shown = rows.slice(at * PAGE, at * PAGE + PAGE);
  const live = rows.filter((d) => d.status === 'ISSUED');
  const filtered = JSON.stringify({ ...f, by: '' }) !== JSON.stringify({ ...NONE, by: '' });
  const describe = [f.q && `${BY[f.by][0]} contains "${f.q}"`, f.from && `from ${fmtDate(f.from)}`, f.to && `to ${fmtDate(f.to)}`, f.mode && MODES[f.mode as Donation['mode']].label, f.type && TYPES[f.type as Donation['type']].label, f.status && (f.status === 'VOID' ? 'Void' : 'Issued')].filter(Boolean).join(', ') || 'None, all receipts';

  const actions = (d: Donation) => (
    <div className="flex justify-end">
      <IconButton icon={Eye} label={`View ${d.receiptNo}`} onClick={() => setView(d.id)} />
      <IconButton icon={Download} label={`Download PDF of ${d.receiptNo}`} onClick={() => getPdf(d, org)} />
      <IconButton icon={Printer} label={`${printLabel(d)} ${d.receiptNo}`} onClick={() => printReceipt(d)} />
      <IconButton icon={Ban} label={d.status === 'VOID' ? `${d.receiptNo} is void` : `Void ${d.receiptNo}`} disabled={d.status === 'VOID'} className="hover:text-red-700" onClick={() => setVoid(d.id)} />
    </div>
  );
  const head = (k: SortKey, label: string, right?: boolean) => (
    <th scope="col" aria-sort={sort.k === k ? (sort.up ? 'ascending' : 'descending') : 'none'} className={cx('py-2.5 pr-4 font-medium', right && 'text-right')}>
      <button type="button" className="inline-flex items-center gap-1 rounded hover:text-slate-900" onClick={() => setSort((s) => ({ k, up: s.k === k ? !s.up : k === 'donorName' }))}>
        {label}{sort.k === k && (sort.up ? <ArrowUp size={13} aria-hidden /> : <ArrowDown size={13} aria-hidden />)}
      </button>
    </th>
  );

  return (
    <>
      <PageHeader title="Receipts" note="Find any receipt, download it again or reprint it." actions={
        <Button variant="blue" icon={FileSpreadsheet} disabled={!rows.length} onClick={() => attempt(async () => { toast(`Exported ${rows.length} ${rows.length === 1 ? 'receipt' : 'receipts'} to ${await exportReceipts(rows, describe)}`); }, 'The Excel file could not be made. Try again.')}>Export to Excel</Button>} />

      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[170px_minmax(0,1fr)]">
          <Field label="Search in">{(a) => <select {...a} className={inputCls} value={f.by} onChange={(e) => set('by', e.target.value)}>{Object.entries(BY).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>}</Field>
          <Field label="Search">{(a) => <div className="relative"><Search size={17} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" /><input {...a} type="search" className={inputCls + ' pl-10'} placeholder={BY[f.by][1]} value={f.q} onChange={(e) => set('q', e.target.value)} /></div>}</Field>
        </div>
        <div className="mt-4 grid grid-cols-2 items-end gap-4 xl:grid-cols-[repeat(5,minmax(0,1fr))_auto]">
          <Field label="From date">{(a) => <input {...a} type="date" className={inputCls} value={f.from} onChange={(e) => set('from', e.target.value)} />}</Field>
          <Field label="To date">{(a) => <input {...a} type="date" className={inputCls} value={f.to} onChange={(e) => set('to', e.target.value)} />}</Field>
          <Field label="Bank">{(a) => <select {...a} className={inputCls} value={f.mode} onChange={(e) => set('mode', e.target.value)}><option value="">All</option>{MODE_KEYS.map((k) => <option key={k} value={k}>{MODES[k].label}</option>)}</select>}</Field>
          <Field label="Category">{(a) => <select {...a} className={inputCls} value={f.type} onChange={(e) => set('type', e.target.value)}><option value="">All</option>{TYPE_KEYS.map((k) => <option key={k} value={k}>{TYPES[k].label}</option>)}</select>}</Field>
          <Field label="Status">{(a) => <select {...a} className={inputCls} value={f.status} onChange={(e) => set('status', e.target.value)}><option value="">All</option><option value="ISSUED">Issued</option><option value="VOID">Void</option></select>}</Field>
          <Button disabled={!filtered} onClick={() => { setF(NONE); setPage(0); }}>Clear filters</Button>
        </div>
        {badRange && <p className="mt-3 text-[13px] font-medium text-red-700">The “from” date is after the “to” date, so nothing can match.</p>}
      </Card>

      <Card bodyClass="">
        <p aria-live="polite" className="border-b border-slate-200 px-5 py-3 text-sm text-slate-600">
          <strong className="font-semibold text-slate-900">{rows.length}</strong> {rows.length === 1 ? 'receipt' : 'receipts'}, <strong className="font-semibold text-slate-900 tabular-nums">{money(live.reduce((s, d) => s + d.amount, 0))}</strong> received{rows.length > live.length && `, ${rows.length - live.length} void not counted`}
        </p>
        {!rows.length ? <Empty title="No receipts match">Change the search or <button type="button" className="font-semibold text-blue-600 hover:underline" onClick={() => setF(NONE)}>clear the filters</button>.</Empty> : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-[13px] text-slate-500">
                  <tr><th className="w-5" aria-hidden />{head('serial', 'Receipt number')}{head('donorName', 'Donor')}{head('donationDate', 'Date')}<th className="py-2.5 pr-4 font-medium">Bank</th><th className="py-2.5 pr-4 font-medium">Category</th><th className="py-2.5 pr-4 font-medium">Status</th>{head('amount', 'Amount', true)}<th className="py-2.5 pr-5 text-right font-medium">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {shown.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <td />
                      <td className="py-2.5 pr-4 font-semibold whitespace-nowrap text-corporate">{d.receiptNo}</td>
                      <td className="max-w-56 py-2.5 pr-4"><span className="block truncate font-semibold">{d.donorName}</span><span className="text-[13px] text-slate-500">{d.pan || 'No PAN'}</span></td>
                      <td className="py-2.5 pr-4 whitespace-nowrap">{fmtDate(d.donationDate)}</td>
                      <td className="py-2.5 pr-4 whitespace-nowrap">{MODES[d.mode].label}</td>
                      <td className="py-2.5 pr-4"><TypePill type={d.type} /></td>
                      <td className="py-2.5 pr-4"><StatusPill d={d} /></td>
                      <td className={cx('py-2.5 pr-4 text-right font-semibold whitespace-nowrap', d.status === 'VOID' && 'text-slate-400 line-through')}>{money(d.amount)}</td>
                      <td className="py-1.5 pr-3">{actions(d)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-slate-200 lg:hidden">
              {shown.map((d) => (
                <li key={d.id} className="px-5 pt-4 pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="font-semibold text-corporate tabular-nums">{d.receiptNo}</p><p className="truncate text-[15px]">{d.donorName}</p></div>
                    <p className={cx('font-display text-xl font-semibold tabular-nums', d.status === 'VOID' && 'text-slate-400 line-through')}>{money(d.amount)}</p>
                  </div>
                  <p className="mt-1 text-[13px] text-slate-500">{fmtDate(d.donationDate)}, {MODES[d.mode].label}, {d.pan || 'no PAN'}</p>
                  <div className="mt-1 flex items-center gap-2"><TypePill type={d.type} /><StatusPill d={d} /><div className="ml-auto">{actions(d)}</div></div>
                </li>
              ))}
            </ul>
          </>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm text-slate-600">
            <span>Page {at + 1} of {pages}</span>
            <span className="flex gap-2"><Button small disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</Button><Button small disabled={at === pages - 1} onClick={() => setPage(at + 1)}>Next</Button></span>
          </div>
        )}
      </Card>

      {view && (
        <Modal wide title={`Receipt ${view.receiptNo}`} onClose={() => setView(null)} footer={<>
          <Button icon={Palette} onClick={() => nav(`/studio/${view.id}`)}>Change design</Button>
          <Button variant="outline" icon={Printer} onClick={() => printReceipt(view)}>{printLabel(view)}</Button>
          <Button variant="primary" icon={Download} onClick={() => getPdf(view, org)}>Download PDF</Button></>}>
          <div className="bg-slate-200 p-4 sm:p-6"><Paper model={toModel(view, org)} template={view.template} /></div>
        </Modal>
      )}
      {voiding && <VoidDialog d={voiding} onClose={() => setVoid(null)} onReissue={(x) => nav('/donations/new', { state: { prefill: { from: x, full: true } } })} />}
    </>
  );
}
