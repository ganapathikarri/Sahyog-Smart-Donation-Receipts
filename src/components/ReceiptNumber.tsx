import { formatSerial } from '../lib/receiptNumber';
import { MODES, TYPES, type DonationType, type PaymentMode } from '../lib/types';
import { cx } from './ui';

/** The receipt number taken apart. Only the segment that changed moves; the serial stays put. */
export function ReceiptNumber({ mode, type, serial, dark, big }: { mode: PaymentMode; type: DonationType; serial: number; dark?: boolean; big?: boolean }) {
  const dash = <span aria-hidden className={cx('font-display font-semibold', dark ? 'text-slate-600' : 'text-slate-300', big ? 'text-[clamp(2rem,7vw,4.5rem)]' : 'text-3xl')}>-</span>;
  const seg = (code: string, label: string, color: string) => (
    <span className="flex flex-col">
      <span className={cx('font-display leading-none font-semibold tabular-nums', color, big ? 'text-[clamp(3rem,11vw,6.25rem)]' : 'text-[40px]')}>
        <span key={code} className="seg-in">{code}</span>
      </span>
      <span className={cx('mt-1 border-t pt-1.5 text-[13px] whitespace-nowrap', dark ? 'border-slate-600 text-slate-300' : 'border-slate-300 text-slate-500')}>{label}</span>
    </span>
  );
  const no = `${MODES[mode].code}-${TYPES[type].code}-${formatSerial(serial)}`;
  return (
    <div role="group" aria-label={`Receipt number ${no}`} className={cx('flex items-start', big ? 'gap-2 sm:gap-3' : 'gap-2')}>
      {seg(MODES[mode].code, MODES[mode].label, dark ? 'text-white' : 'text-corporate')}
      {dash}
      {seg(TYPES[type].code, TYPES[type].label, type === 'CORPUS' ? (dark ? 'text-[#8ea2f5]' : 'text-indigo-600') : dark ? 'text-[#2dd4bf]' : 'text-teal-600')}
      {dash}
      {seg(formatSerial(serial), 'Global serial', dark ? 'text-white' : 'text-slate-900')}
    </div>
  );
}
