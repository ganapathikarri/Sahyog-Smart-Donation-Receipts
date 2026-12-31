import { ArrowLeft, FilePlus2, FileSpreadsheet, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CORPUS, GENERAL } from '../components/charts';
import { attempt, toast } from '../components/toast';
import { Button, Card, Empty, PageHeader, StatusPill, TypePill, cx, inputCls } from '../components/ui';
import { buildDonors, type Donor } from '../lib/donors';
import { exportDonors } from '../lib/excel';
import { fmtDate, money } from '../lib/format';
import { useStore } from '../lib/store';
import { MODES } from '../lib/types';

export default function Donors() {
  const { donations } = useStore();
  const { key } = useParams();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const donors = useMemo(() => buildDonors(donations), [donations]);
  const s = q.trim().toLowerCase();
  const list = donors.filter((d) => !s || `${d.name}\n${d.pan}\n${d.mobile}\n${d.email}`.toLowerCase().includes(s));
  const open = donors.find((d) => d.key === key);

  return (
    <>
      <PageHeader title="Donors" note="Built from receipts and matched by PAN, or by mobile number without one." actions={
        <Button variant="blue" icon={FileSpreadsheet} disabled={!list.length} onClick={() => attempt(async () => { toast(`Exported ${list.length} ${list.length === 1 ? 'donor' : 'donors'} to ${await exportDonors(list)}`); }, 'The Excel file could not be made. Try again.')}>Export to Excel</Button>} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card bodyClass="" className={open ? 'max-lg:hidden' : ''}>
          <div className="relative border-b border-slate-200 p-4">
            <Search size={17} aria-hidden className="absolute top-1/2 left-7 -translate-y-1/2 text-slate-400" />
            <input type="search" aria-label="Search donors" className={inputCls + ' pl-10'} placeholder="Name, PAN, mobile or email" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {!list.length ? <Empty title="No donors match">Check the spelling or search by mobile number.</Empty> : (
            <ul className="divide-y divide-slate-200">
              {list.map((d) => (
                <li key={d.key}>
                  <Link to={`/donors/${encodeURIComponent(d.key)}`} aria-current={d.key === key ? 'true' : undefined} className={cx('flex items-center justify-between gap-4 px-5 py-3 transition-colors', d.key === key ? 'bg-teal-50' : 'hover:bg-slate-50')}>
                    <span className="min-w-0"><span className="block truncate text-[15px] font-semibold">{d.name}</span><span className="block text-[13px] text-slate-500">{d.pan || d.mobile}</span></span>
                    <span className="text-right"><span className="block font-display text-lg leading-tight font-semibold tabular-nums">{money(d.total)}</span><span className="block text-[13px] text-slate-500">{d.count} {d.count === 1 ? 'donation' : 'donations'}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        {open ? <Detail d={open} onNew={() => nav('/donations/new', { state: { prefill: { from: open } } })} />
          : <Card className="max-lg:hidden"><Empty title="Choose a donor">Their contact details and donation history appear here.</Empty></Card>}
      </div>
    </>
  );
}

function Detail({ d, onNew }: { d: Donor; onNew: () => void }) {
  const live = d.donations.filter((x) => x.status === 'ISSUED');
  const g = live.filter((x) => x.type === 'GENERAL').reduce((s, x) => s + x.amount, 0);
  return (
    <Card bodyClass="">
      <div className="p-5">
        <Link to="/donors" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 lg:hidden"><ArrowLeft size={16} aria-hidden />All donors</Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h2 className="text-2xl leading-tight font-semibold">{d.name}</h2>
          <Button variant="primary" small icon={FilePlus2} onClick={onNew}>New donation from this donor</Button>
        </div>
        <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {[['PAN', d.pan || 'Not given'], ['Mobile', `+91 ${d.mobile}`], ['Email', d.email || 'Not given'], ['Address', d.address]].map(([k, v]) => <div key={k}><dt className="text-[13px] text-slate-500">{k}</dt><dd className="font-medium break-words">{v}</dd></div>)}
        </dl>
      </div>
      <div className="border-y border-slate-200 bg-slate-50 p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm text-slate-500">Total donated</p><p className="font-display text-[32px] leading-none font-semibold tabular-nums">{money(d.total)}</p></div>
          <p className="text-[13px] text-slate-500">{d.count} {d.count === 1 ? 'donation' : 'donations'}{d.last && `, last on ${fmtDate(d.last)}`}</p>
        </div>
        {d.total > 0 && <>
          <div className="mt-3 flex h-3 gap-0.5" aria-hidden>
            {g > 0 && <div className="rounded-sm" style={{ flex: g, background: GENERAL }} />}{d.total - g > 0 && <div className="rounded-sm" style={{ flex: d.total - g, background: CORPUS }} />}
          </div>
          <p className="mt-2 flex flex-wrap gap-x-5 text-[13px] text-slate-600">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: GENERAL }} />General {money(g)}</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: CORPUS }} />Corpus {money(d.total - g)}</span>
          </p></>}
      </div>
      <h3 className="px-5 pt-4 pb-2 text-lg font-semibold">Donation history</h3>
      <ul className="divide-y divide-slate-200 border-t border-slate-200">
        {[...d.donations].reverse().map((x) => (
          <li key={x.id}>
            <Link to={`/studio/${x.id}`} className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-slate-50">
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-corporate tabular-nums">{x.receiptNo}</span><span className="block text-[13px] text-slate-500">{fmtDate(x.donationDate)}, {MODES[x.mode].label}</span></span>
              <span className="max-sm:hidden"><TypePill type={x.type} /></span><StatusPill d={x} />
              <span className={cx('w-24 text-right text-[15px] font-semibold tabular-nums', x.status === 'VOID' && 'text-slate-400 line-through')}>{money(x.amount)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
