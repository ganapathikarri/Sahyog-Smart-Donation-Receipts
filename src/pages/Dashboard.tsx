import { HandHeart, IndianRupee, Landmark, Plus, ReceiptText, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BankBars, CORPUS, GENERAL, MonthlyChart, TypeDonut, TypeLegend } from '../components/charts';
import { Card, Empty, PageHeader, StatusPill, TypePill, cx } from '../components/ui';
import { fmtDate, fromISO, money, percent, todayISO, toISO } from '../lib/format';
import { formatSerial } from '../lib/receiptNumber';
import { useStore } from '../lib/store';
import { MODES, TYPES, type Donation } from '../lib/types';

type Range = '6m' | 'fy' | 'all';
const RANGES: [Range, string][] = [['6m', 'Last 6 months'], ['fy', 'This financial year'], ['all', 'All time']];

function monthsFor(range: Range, donations: Donation[]) {
  const now = new Date();
  let start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  if (range === 'fy') start = new Date(now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1, 3, 1);
  if (range === 'all' && donations.length) {
    const d = fromISO(donations.reduce((m, x) => (x.donationDate < m ? x.donationDate : m), todayISO()));
    start = new Date(d.getFullYear(), d.getMonth(), 1);
  }
  const out: string[] = [];
  for (const d = new Date(start); d <= now; d.setMonth(d.getMonth() + 1)) out.push(toISO(d).slice(0, 7));
  return { start: toISO(start), months: out.slice(-24) };
}

const total = (x: Donation[]) => x.reduce((s, d) => s + d.amount, 0);
const count = (n: number) => `${n} ${n === 1 ? 'receipt' : 'receipts'}`;

/** The register as one continuous tape: a single serial runs through every bank and category. */
function Register({ donations, lastSerial }: { donations: Donation[]; lastSerial: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (box.current) box.current.scrollLeft = box.current.scrollWidth; }, [lastSerial]);
  return (
    <section className="mb-6 rounded-lg bg-slate-900 p-5 text-white">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-lg font-semibold">Receipt register</h2>
        <p className="text-[13px] text-slate-300">One serial across all banks and categories. Void numbers are never reused.</p>
      </div>
      <div ref={box} tabIndex={0} aria-label="Receipts in serial order" className="mt-4 overflow-x-auto pb-1">
        <ol className="flex w-max min-w-full">
          {donations.slice(-16).map((d) => {
            const isVoid = d.status === 'VOID';
            return (
              <li key={d.id} className="border-r border-dashed border-slate-400 bg-white first:rounded-l">
                <Link to={`/studio/${d.id}`} className={cx('block w-36 px-4 py-3 transition-colors hover:bg-teal-50', isVoid && 'bg-slate-100')}>
                  <span className="flex items-center justify-between text-sm font-semibold">
                    <span><span className="text-corporate">{MODES[d.mode].code}</span> <span className={d.type === 'CORPUS' ? 'text-indigo-600' : 'text-teal-700'}>{TYPES[d.type].code}</span></span>
                    {isVoid && <span className="text-xs text-red-700">Void</span>}
                  </span>
                  <span className={cx('block font-display text-[34px] leading-tight font-semibold tabular-nums', isVoid ? 'text-slate-400 line-through decoration-red-700 decoration-2' : 'text-slate-900')}>{formatSerial(d.serial)}</span>
                  <span className="block truncate text-[13px] text-slate-600">{d.donorName}</span>
                  <span className={cx('block text-[13px] tabular-nums', isVoid ? 'text-slate-400 line-through' : 'text-slate-900')}>{money(d.amount)}</span>
                </Link>
              </li>
            );
          })}
          <li className="min-w-40 flex-1 rounded-r bg-teal-600">
            <Link to="/donations/new" className="flex h-full flex-col px-4 py-3 transition-colors hover:bg-teal-700">
              <span className="text-sm font-semibold">Next</span>
              <span className="font-display text-[34px] leading-tight font-semibold tabular-nums">{formatSerial(lastSerial + 1)}</span>
              <span className="mt-auto flex items-center gap-1.5 text-[13px] font-semibold"><Plus size={15} aria-hidden />New donation</span>
            </Link>
          </li>
        </ol>
      </div>
    </section>
  );
}

function Figure({ icon: Icon, badge, label, value, note, className }: { icon: LucideIcon; badge: string; label: string; value: string; note: string; className?: string }) {
  return (
    <div className={cx('bg-white p-4 sm:p-5', className)}>
      <p className="flex items-center gap-2.5 text-sm leading-tight text-slate-500"><span className={cx('flex size-8 shrink-0 items-center justify-center rounded-md', badge)}><Icon size={17} aria-hidden /></span>{label}</p>
      <p className="mt-2.5 font-display text-[clamp(1.4rem,6.4vw,2rem)] leading-none font-semibold tabular-nums">{value}</p>
      <p className="mt-1.5 text-[13px] text-slate-500">{note}</p>
    </div>
  );
}

export default function Dashboard() {
  const { donations, lastSerial } = useStore();
  const [range, setRange] = useState<Range>('6m');
  const v = useMemo(() => {
    const { start, months } = monthsFor(range, donations);
    const inRange = donations.filter((d) => d.donationDate >= start);
    const live = inRange.filter((d) => d.status === 'ISSUED');
    return { months, live, voids: inRange.length - live.length, general: live.filter((d) => d.type === 'GENERAL'), corpus: live.filter((d) => d.type === 'CORPUS') };
  }, [donations, range]);
  const recent = [...donations].sort((a, b) => b.serial - a.serial).slice(0, 6);
  const sum = total(v.live);

  return (
    <>
      <PageHeader title="Dashboard" note="Void receipts are left out of every amount." actions={
        <div role="group" aria-label="Period" className="flex rounded-md border border-slate-300 bg-white p-0.5">
          {RANGES.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={range === k} onClick={() => setRange(k)} className={cx('h-9 rounded px-3 text-[13px] font-semibold transition-colors', range === k ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900')}>{label}</button>
          ))}
        </div>} />

      <Register donations={donations} lastSerial={lastSerial} />

      <Card className="mb-6" bodyClass="grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-slate-200 xl:grid-cols-4">
        <Figure icon={IndianRupee} badge="bg-slate-900 text-white" label="Total donations" value={money(sum)} note={v.live.length ? `Average ${money(Math.round(sum / v.live.length))} per receipt` : 'No receipts in this period'} />
        <Figure icon={HandHeart} badge="bg-teal-600 text-white" label="General donations" value={money(total(v.general))} note={count(v.general.length)} />
        <Figure icon={Landmark} badge="bg-indigo-600 text-white" label="Corpus donations" value={money(total(v.corpus))} note={count(v.corpus.length)} />
        <Figure icon={ReceiptText} badge="bg-slate-100 text-slate-700" label="Receipts issued" value={String(v.live.length)} note={v.voids ? `${v.voids} more marked void` : 'None marked void'} />
      </Card>

      <div className="mb-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card title="Donations by month" note="By donation date" actions={<TypeLegend />}><MonthlyChart donations={v.live} months={v.months} /></Card>
        <Card title="General and Corpus">
          <TypeDonut general={total(v.general)} corpus={total(v.corpus)} />
          <dl className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
            {([['General', v.general, GENERAL], ['Corpus', v.corpus, CORPUS]] as const).map(([label, x, c]) => (
              <div key={label} className="flex items-center gap-3 py-3">
                <span className="size-3 rounded-[3px]" style={{ background: c }} />
                <dt className="flex-1 text-[15px] font-semibold">{label}<span className="block text-[13px] font-normal text-slate-500">{count(x.length)}{x.length ? `, average ${money(Math.round(total(x) / x.length))}` : ''}</span></dt>
                <dd className="text-right font-display text-xl font-semibold tabular-nums">{money(total(x))}<span className="block font-sans text-[13px] font-normal text-slate-500">{percent(total(x), sum)}</span></dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_2fr]">
        <Card title="Collections by bank"><BankBars donations={v.live} /></Card>
        <Card title="Recent donations" bodyClass="pt-2 pb-1" actions={<Link to="/receipts" className="rounded text-sm font-semibold text-blue-600 hover:underline">View all receipts</Link>}>
          {recent.length ? (
            <ul className="divide-y divide-slate-200 border-t border-slate-200">
              {recent.map((d) => (
                <li key={d.id}>
                  <Link to={`/studio/${d.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3 transition-colors hover:bg-slate-50 sm:grid-cols-[7.5rem_1fr_5rem_4.5rem_7rem]">
                    <span className="text-sm font-semibold text-corporate tabular-nums max-sm:order-2 max-sm:col-span-2 max-sm:text-[13px] max-sm:font-normal max-sm:text-slate-500">{d.receiptNo}</span>
                    <span className="min-w-0"><span className="block truncate text-[15px] font-semibold">{d.donorName}</span><span className="block text-[13px] text-slate-500">{fmtDate(d.donationDate)}, {MODES[d.mode].label}</span></span>
                    <span className="max-sm:hidden"><TypePill type={d.type} /></span>
                    <span className="max-sm:hidden"><StatusPill d={d} /></span>
                    <span className={cx('text-right text-[15px] font-semibold tabular-nums', d.status === 'VOID' && 'text-slate-400 line-through')}>{money(d.amount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty title="No donations yet">Record the first one to see it here.</Empty>}
        </Card>
      </div>
    </>
  );
}
