import { useEffect, useRef, useState } from 'react';
import { MONTHS, money, moneyShort, percent } from '../lib/format';
import { MODES, MODE_KEYS, type Donation } from '../lib/types';

export const GENERAL = '#0D9488', CORPUS = '#3B5BDB', BANK = '#163A59';

const Key = ({ color, label }: { color: string; label: string }) => (
  <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-600"><span className="size-2.5 rounded-[3px]" style={{ background: color }} />{label}</span>
);
export const TypeLegend = () => <div className="flex gap-4"><Key color={GENERAL} label="General" /><Key color={CORPUS} label="Corpus" /></div>;

function niceMax(v: number) {
  if (v <= 0) return 1000;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 5, 6, 8, 10].map((k) => k * p).find((x) => x >= v)!;
}

/** Column with a rounded top and a square base. */
const column = (x: number, y: number, w: number, h: number, round: boolean) => {
  const r = round ? Math.min(4, h, w / 2) : 0;
  return `M${x} ${y + h}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h}Z`;
};

export function MonthlyChart({ donations, months }: { donations: Donation[]; months: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(600);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  const rows = months.map((key) => {
    const inMonth = donations.filter((d) => d.donationDate.startsWith(key));
    const sum = (t: string) => inMonth.filter((d) => d.type === t).reduce((s, d) => s + d.amount, 0);
    const [y, m] = key.split('-').map(Number);
    const g = sum('GENERAL'), c = sum('CORPUS');
    return { key, short: MONTHS[m - 1], label: `${MONTHS[m - 1]} ${y}`, g, c, total: g + c, n: inMonth.length };
  });

  const H = 285, L = 52, T = 24, B = 28, ph = H - T - B, pw = W - L - 4;
  const max = niceMax(Math.max(...rows.map((r) => r.total)));
  const band = pw / rows.length, bw = Math.min(24, band * 0.55);
  const y = (v: number) => T + ph - (v / max) * ph;
  const every = Math.ceil(rows.length / Math.max(1, Math.floor(pw / 40)));
  const peak = rows.reduce((b, r, i) => (r.total > rows[b].total ? i : b), 0);
  const h = hover === null ? null : rows[hover];

  return (
    <div>
      <div ref={box} className="relative">
        <svg width={W} height={H} role="img" aria-label="Donations by month, split into General and Corpus. The table below has the same figures." onPointerLeave={() => setHover(null)} className="block max-w-full">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1={L} x2={W - 4} y1={y(max * t)} y2={y(max * t)} stroke={t ? '#E2E8F0' : '#94A3B8'} />
              <text x={L - 8} y={y(max * t) + 4} textAnchor="end" fontSize="12" fill="#64748B">{moneyShort(max * t)}</text>
            </g>
          ))}
          {rows.map((r, i) => {
            const cxp = L + band * i + band / 2, x = cxp - bw / 2;
            const gh = (r.g / max) * ph, ch = (r.c / max) * ph, gap = r.g && r.c ? 2 : 0;
            return (
              <g key={r.key}>
                {hover === i && <rect x={L + band * i} y={T} width={band} height={ph} fill="#F1F5F9" />}
                {r.g > 0 && <path d={column(x, y(r.g), bw, gh, !r.c)} fill={GENERAL} />}
                {r.c > 0 && <path d={column(x, y(r.total), bw, Math.max(1, ch - gap), true)} fill={CORPUS} />}
                {i === peak && r.total > 0 && <text x={cxp} y={y(r.total) - 7} textAnchor="middle" fontSize="12" fontWeight="600" fill="#0F172A">{moneyShort(r.total)}</text>}
                {(rows.length - 1 - i) % every === 0 && <text x={cxp} y={H - 8} textAnchor="middle" fontSize="12" fill="#64748B">{r.short}</text>}
                <rect x={L + band * i} y={0} width={band} height={H} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />
              </g>
            );
          })}
        </svg>
        {h && hover !== null && (
          <div className="pointer-events-none absolute top-1 z-10 w-40 rounded-md border border-slate-200 bg-white p-2.5 text-[13px] shadow-md"
            style={{ left: Math.min(W - 164, Math.max(0, L + band * hover + band / 2 + (hover > rows.length / 2 ? -160 - bw : bw))) }}>
            <p className="font-semibold">{h.label}</p>
            <p className="mt-1 flex justify-between"><Key color={GENERAL} label="General" /><span className="tabular-nums">{money(h.g)}</span></p>
            <p className="flex justify-between"><Key color={CORPUS} label="Corpus" /><span className="tabular-nums">{money(h.c)}</span></p>
            <p className="mt-1 flex justify-between border-t border-slate-200 pt-1 font-semibold"><span>{h.n} {h.n === 1 ? 'receipt' : 'receipts'}</span><span className="tabular-nums">{money(h.total)}</span></p>
          </div>
        )}
      </div>
      <details className="mt-2 text-[13px]">
        <summary className="inline-block rounded text-slate-500 hover:text-slate-900">View as table</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-right">
            <thead className="text-slate-500"><tr><th className="py-1 text-left font-medium">Month</th><th className="font-medium">General</th><th className="font-medium">Corpus</th><th className="font-medium">Total</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.key} className="border-t border-slate-200"><td className="py-1 text-left">{r.label}</td><td>{money(r.g)}</td><td>{money(r.c)}</td><td className="font-semibold">{money(r.total)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function TypeDonut({ general, corpus }: { general: number; corpus: number }) {
  const total = general + corpus, R = 64, C = 2 * Math.PI * R;
  const share = total ? general / total : 0;
  const gap = general && corpus ? 3 : 0;
  const arc = (from: number, frac: number, color: string, label: string) => frac > 0 && (
    <circle cx="80" cy="80" r={R} fill="none" stroke={color} strokeWidth="20" strokeDasharray={`${Math.max(1, frac * C - gap)} ${C}`} strokeDashoffset={-from * C - gap / 2} transform="rotate(-90 80 80)"><title>{label}</title></circle>
  );
  return (
    <svg viewBox="0 0 160 160" className="mx-auto block w-44" role="img" aria-label={`General ${percent(general, total)}, Corpus ${percent(corpus, total)} of ${money(total)}`}>
      {!total && <circle cx="80" cy="80" r={R} fill="none" stroke="#E2E8F0" strokeWidth="20" />}
      {arc(0, share, GENERAL, `General ${money(general)}`)}
      {total > 0 && arc(share, 1 - share, CORPUS, `Corpus ${money(corpus)}`)}
      <text x="80" y="82" textAnchor="middle" fontSize="23" fontWeight="600" fill="#0F172A" fontFamily="Anek Latin">{moneyShort(total)}</text>
      <text x="80" y="98" textAnchor="middle" fontSize="11.5" fill="#64748B">total</text>
    </svg>
  );
}

export function BankBars({ donations }: { donations: Donation[] }) {
  const rows = MODE_KEYS.map((k) => {
    const x = donations.filter((d) => d.mode === k);
    return { k, n: x.length, sum: x.reduce((s, d) => s + d.amount, 0) };
  });
  const max = Math.max(1, ...rows.map((r) => r.sum)), total = rows.reduce((s, r) => s + r.sum, 0);
  return (
    <ul className="space-y-5">
      {rows.map((r) => (
        <li key={r.k} title={`${MODES[r.k].label}: ${money(r.sum)} from ${r.n} receipts`}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[15px] font-semibold">{MODES[r.k].label} <span className="font-normal text-slate-500">{MODES[r.k].code}</span></span>
            <span className="font-display text-xl font-semibold tabular-nums">{money(r.sum)}</span>
          </div>
          <div className="mt-1.5 h-3"><div className="h-full rounded-r" style={{ width: `${(r.sum / max) * 100}%`, minWidth: r.sum ? 3 : 0, background: BANK }} /></div>
          <p className="mt-1 text-[13px] text-slate-500">{r.n} {r.n === 1 ? 'receipt' : 'receipts'}, {percent(r.sum, total)} of the total</p>
        </li>
      ))}
    </ul>
  );
}
