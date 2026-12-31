import { cx } from './ui';
import type { Organisation } from '../lib/types';

export const Mark = ({ size = 32, className }: { size?: number; className?: string }) => (
  <svg viewBox="0 0 34 24" width={size} height={(size * 24) / 34} className={className} aria-hidden>
    <circle cx="12" cy="12" r="11" fill="#0D9488" /><circle cx="22" cy="12" r="11" fill="#3B5BDB" />
    <path d="M17 2.2a11 11 0 0 1 0 19.6 11 11 0 0 1 0-19.6z" fill="#fff" />
  </svg>
);

export const Wordmark = ({ className }: { className?: string }) => (
  <span className={cx('flex items-center gap-3 text-white', className)}>
    <Mark size={36} />
    <span className="leading-none">
      <span className="block font-display text-[22px] leading-none font-semibold tracking-wide">SAHYOG</span>
      <span lang="hi" className="mt-1 block text-[15px] leading-none text-slate-300" style={{ fontFamily: 'Anek Devanagari' }}>सहयोग</span>
    </span>
  </span>
);

export const OrgLogo = ({ org, size = 28 }: { org: Organisation; size?: number }) => org.logo
  ? <img src={org.logo.dataUrl} alt="" className="shrink-0 rounded bg-white object-contain" style={{ width: size, height: size }} />
  : <span className="flex shrink-0 items-center justify-center rounded bg-white" style={{ width: size, height: size }}><Mark size={size * 0.8} /></span>;
