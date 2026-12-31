import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { cx } from './ui';

interface Toast { id: number; text: string; bad?: boolean }
let items: Toast[] = [];
let next = 1;
const subs = new Set<() => void>();
const emit = () => subs.forEach((s) => s());
const drop = (id: number) => { items = items.filter((t) => t.id !== id); emit(); };

export function toast(text: string, bad = false) {
  const id = next++;
  items = [...items.slice(-2), { id, text, bad }];
  emit();
  setTimeout(() => drop(id), bad ? 8000 : 4500);
}

/** Runs an action and turns any failure into a message instead of a silent dead button. */
export async function attempt<T>(fn: () => T | Promise<T>, fallback = 'That did not work. Try again.'): Promise<T | undefined> {
  try { return await fn(); } catch (e) {
    console.error(e);
    toast(e instanceof Error && e.name === 'Error' && e.message ? e.message : fallback, true);
    return undefined;
  }
}

export function Toasts() {
  const list = useSyncExternalStore((s) => { subs.add(s); return () => { subs.delete(s); }; }, () => items);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-4 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:items-end">
      {list.map((t) => (
        <div key={t.id} className={cx('toast-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-md py-3 pr-2 pl-4 text-sm font-medium text-white shadow-lg', t.bad ? 'bg-red-800' : 'bg-slate-900')}>
          {t.bad ? <CircleAlert size={18} className="mt-px shrink-0" aria-hidden /> : <CircleCheck size={18} className="mt-px shrink-0 text-teal-400" aria-hidden />}
          <span className="flex-1">{t.text}</span>
          <button type="button" aria-label="Dismiss" className="rounded p-0.5 text-white/70 hover:text-white" onClick={() => drop(t.id)}><X size={16} /></button>
        </div>
      ))}
    </div>
  );
}
