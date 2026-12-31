import { X, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { TYPES, type Donation, type DonationType } from '../lib/types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ---------- buttons ---------- */

const VARIANTS = {
  primary: 'bg-teal-600 text-white hover:bg-teal-700',
  blue: 'bg-blue-600 text-white hover:bg-blue-700',
  outline: 'border border-blue-600 bg-white text-blue-600 hover:bg-blue-50',
  quiet: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  danger: 'bg-red-700 text-white hover:bg-red-800',
};
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: keyof typeof VARIANTS; icon?: LucideIcon; small?: boolean }

export function Button({ variant = 'quiet', icon: Icon, small, className, children, type = 'button', ...rest }: BtnProps) {
  return (
    <button type={type} {...rest} className={cx(
      'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50',
      small ? 'h-9 px-3 text-[13px]' : 'h-11 px-4 text-sm', VARIANTS[variant], className)}>
      {Icon && <Icon size={small ? 15 : 17} aria-hidden />}{children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className, ...rest }: { icon: LucideIcon; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} title={label} {...rest}
      className={cx('inline-flex size-9 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent', className)}>
      <Icon size={17} aria-hidden />
    </button>
  );
}

/* ---------- form fields ---------- */

export const inputCls = 'block h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-2 focus:outline-offset-0 focus:outline-teal-600/30 aria-invalid:border-red-600 aria-invalid:focus:outline-red-600/25';

export interface FieldAria { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }

export function Field({ label, optional, error, hint, className, children }: {
  label: string; optional?: boolean; error?: string; hint?: ReactNode; className?: string; children: (a: FieldAria) => ReactNode;
}) {
  const id = useId();
  const note = error || hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-sm font-semibold text-slate-800">
        {label}{optional && <span className="text-xs font-normal text-slate-500">Optional</span>}
      </label>
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? `${id}-n` : undefined })}
      {note && <div id={`${id}-n`} className={cx('mt-1.5 text-[13px] leading-snug', error ? 'font-medium text-red-700' : 'text-slate-500')}>{note}</div>}
    </div>
  );
}

/** Radio group drawn as side-by-side choices. */
export function Choice<T extends string>({ label, value, options, onChange, dark, error }: {
  label: string; value: T | ''; options: { value: T; label: string; code?: string }[]; onChange: (v: T) => void; dark?: boolean; error?: string;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className={cx('mb-1.5 text-sm font-semibold', dark ? 'text-slate-200' : 'text-slate-800')}>{label}</legend>
      <div className="flex gap-2">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label key={o.value} className={cx(
              'flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border px-2 text-sm font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-600',
              dark
                ? on ? 'border-white bg-white text-slate-900' : 'border-slate-600 text-slate-200 hover:border-slate-400'
                : on ? 'border-teal-600 bg-teal-50 text-teal-700' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400')}>
              <input type="radio" className="sr-only" name={name} checked={on} onChange={() => onChange(o.value)} />
              <span className="truncate">{o.label}</span>
              {o.code && <span className={cx('hidden font-display text-[13px] font-semibold min-[420px]:inline', on ? (dark ? 'text-slate-500' : 'text-teal-700') : dark ? 'text-slate-400' : 'text-slate-500')}>{o.code}</span>}
            </label>
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-[13px] font-medium text-red-700">{error}</p>}
    </fieldset>
  );
}

/* ---------- layout ---------- */

export function PageHeader({ title, note, actions }: { title: string; note?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <h1 className="text-[28px] leading-tight font-semibold">{title}</h1>
        {note && <p className="mt-1 max-w-[70ch] text-[15px] text-slate-500">{note}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, note, actions, className, bodyClass, children }: { title?: string; note?: ReactNode; actions?: ReactNode; className?: string; bodyClass?: string; children: ReactNode }) {
  return (
    <section className={cx('min-w-0 rounded-lg border border-slate-200 bg-white', className)}>
      {title && (
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4 pb-1">
          <div>
            <h2 className="text-lg leading-snug font-semibold">{title}</h2>
            {note && <p className="text-[13px] text-slate-500">{note}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={bodyClass ?? 'p-5'}>{children}</div>
    </section>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="font-display text-lg font-semibold">{title}</p>
      <div className="mt-1 text-sm text-slate-500">{children}</div>
    </div>
  );
}

/* ---------- pills ---------- */

const pill = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap';
export const TypePill = ({ type }: { type: DonationType }) =>
  <span className={cx(pill, type === 'CORPUS' ? 'bg-indigo-50 text-indigo-600' : 'bg-teal-50 text-teal-700')}>{TYPES[type].label}</span>;
export const StatusPill = ({ d }: { d: Donation }) => d.status === 'VOID'
  ? <span className={cx(pill, 'bg-red-100 text-red-800')} title={d.voidReason}>Void</span>
  : <span className={cx(pill, 'bg-green-100 text-green-700')}>Issued</span>;
export const DemoTag = ({ children = 'Demo only' }: { children?: ReactNode }) =>
  <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-amber-700">{children}</span>;

/* ---------- modal ---------- */

export function Modal({ title, onClose, wide, footer, children }: { title: string; onClose: () => void; wide?: boolean; footer?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = ''; };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className={cx('flex max-h-[92dvh] w-[calc(100vw-24px)] flex-col overflow-hidden rounded-lg bg-white', wide ? 'max-w-[760px]' : 'max-w-[480px]')}>
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 py-2.5 pr-2.5 pl-5">
          <h2 id={id} className="text-lg font-semibold">{title}</h2>
          <IconButton icon={X} label="Close" onClick={onClose} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3">{footer}</div>}
      </div>
    </dialog>
  );
}
