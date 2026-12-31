const inr0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** ₹1,25,000 (paise only when there are any) */
export const money = (n: number) => '₹' + (Number.isInteger(n) ? inr0 : inr2).format(n);
/** ₹1,25,000.00: receipts always show paise */
export const moneyExact = (n: number) => '₹' + inr2.format(n);
/** Axis labels: ₹50K, ₹1.5L, ₹2Cr */
export function moneyShort(n: number) {
  const f = (v: number, s: string) => '₹' + Number(v.toFixed(1)) + s;
  if (n >= 1e7) return f(n / 1e7, 'Cr');
  if (n >= 1e5) return f(n / 1e5, 'L');
  if (n >= 1e3) return f(n / 1e3, 'K');
  return '₹' + n;
}

/** 0.4 -> "40%"; a small non-zero share reads "<1%", never "0%" */
export const percent = (part: number, whole: number) => {
  if (!whole || !part) return '0%';
  const p = (part / whole) * 100;
  return p < 1 ? '<1%' : p > 99 && p < 100 ? '>99%' : `${Math.round(p)}%`;
};

const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());
export const fromISO = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtDate(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(iso)) return '';
  const d = iso.length > 10 ? new Date(iso) : fromISO(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const two = (n: number) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''));

function words(n: number): string {
  const out: string[] = [];
  const crore = Math.floor(n / 1e7);
  if (crore) out.push(words(crore) + ' crore');
  n %= 1e7;
  const lakh = Math.floor(n / 1e5);
  if (lakh) out.push(two(lakh) + ' lakh');
  n %= 1e5;
  const thousand = Math.floor(n / 1e3);
  if (thousand) out.push(two(thousand) + ' thousand');
  n %= 1e3;
  const hundred = Math.floor(n / 100);
  if (hundred) out.push(ONES[hundred] + ' hundred');
  n %= 100;
  if (n) out.push((out.length ? 'and ' : '') + two(n));
  return out.join(' ');
}

/** Indian numbering: Rupees one lakh twenty-five thousand only */
export function amountInWords(amount: number) {
  const total = Math.round(amount * 100);
  if (!Number.isFinite(total) || total <= 0) return '';
  const rupees = Math.floor(total / 100);
  const paise = total % 100;
  const r = rupees ? `Rupees ${words(rupees)}` : '';
  const p = paise ? `${two(paise)} paise` : '';
  return [r, p].filter(Boolean).join(' and ').replace(/^./, (c) => c.toUpperCase()) + ' only';
}
