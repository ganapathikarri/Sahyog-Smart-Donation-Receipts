import { LogIn } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Wordmark } from '../components/brand';
import { ReceiptNumber } from '../components/ReceiptNumber';
import { attempt } from '../components/toast';
import { Button, Choice, DemoTag } from '../components/ui';
import { signIn, useStore } from '../lib/store';
import { todayISO } from '../lib/format';
import { MODES, MODE_KEYS, TYPES, TYPE_KEYS, type DonationType, type PaymentMode, type TemplateId } from '../lib/types';
import { fromInput } from '../receipts/model';
import { ReceiptSvg } from '../receipts/ReceiptSvg';

const DESIGN: Record<PaymentMode, TemplateId> = { AXIS: 'corporate', IDFC: 'counterfoil', CASH: 'ledger' };

export default function Login() {
  const { org, lastSerial, signedIn } = useStore();
  const [mode, setMode] = useState<PaymentMode>('AXIS');
  const [type, setType] = useState<DonationType>('GENERAL');
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const model = useMemo(() => fromInput({
    donorName: 'Meera Kulkarni', amount: 25000, donationDate: todayISO(), address: '4 Lotus Residency, Kothrud, Pune 411038', pan: 'DEMPK0001A',
    mobile: '9000000001', email: 'meera.kulkarni@example.com', mode, type, reference: mode === 'CASH' ? 'CASH-VCH-005' : `DEMO${mode}000105`,
  }, lastSerial + 1, org), [mode, type, lastSerial, org]);
  if (signedIn) return <Navigate to={from} replace />;

  return (
    <main className="relative min-h-dvh overflow-hidden bg-slate-900 text-white">
      {/* Receipts on the desk */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[44%] bg-corporate lg:block">
        <div className="absolute top-[9%] left-[34%] w-[74%] rotate-[9deg] opacity-90"><div className="paper"><ReceiptSvg model={model} template="certificate" className="block w-full" /></div></div>
        <div className="absolute top-[7%] -left-[9%] w-[80%] -rotate-[3deg]"><div className="paper"><ReceiptSvg model={model} template={DESIGN[mode]} className="block w-full" /></div></div>
      </div>

      <div className="relative flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:w-[52%] lg:py-9 xl:px-16">
        <Wordmark />
        <div className="my-auto max-w-[620px] py-8">
          <h1 className="text-[clamp(1.9rem,4.4vw,3.1rem)] leading-[1.08] font-semibold text-balance">Every donation gets its own number, and keeps it.</h1>
          <p className="mt-4 max-w-[52ch] text-[17px] leading-relaxed text-slate-300">Record a donation, issue a numbered receipt and hand over the PDF. Change the bank or category below: the prefix follows, the serial does not move.</p>

          <div className="mt-8 mb-6"><ReceiptNumber mode={mode} type={type} serial={lastSerial + 1} dark big /></div>
          <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
            <Choice dark label="Payment mode" value={mode} onChange={setMode} options={MODE_KEYS.map((k) => ({ value: k, label: MODES[k].label }))} />
            <Choice dark label="Donation type" value={type} onChange={setType} options={TYPE_KEYS.map((k) => ({ value: k, label: TYPES[k].label }))} />
          </div>

          <div className="mt-8 flex flex-col gap-4 rounded-lg bg-white p-5 text-slate-900 sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold">Demo access <DemoTag>No real sign-in</DemoTag></p>
              <p className="mt-1 text-sm text-slate-500">No password is asked for or stored. Please don’t enter real donor details.</p>
            </div>
            <Button variant="primary" icon={LogIn} className="h-12 px-5 text-[15px]" onClick={() => attempt(() => { signIn(); nav(from, { replace: true }); })}>Enter demo</Button>
          </div>
        </div>
        <p className="text-[13px] text-slate-400">Browser-only demonstration with invented organisation and donor data.</p>
        <div aria-hidden className="-mx-5 mt-8 -mb-6 h-72 overflow-hidden bg-corporate px-8 pt-8 sm:-mx-10 lg:hidden"><div className="paper mx-auto max-w-md rotate-[-2deg]"><ReceiptSvg model={model} template={DESIGN[mode]} className="block w-full" /></div></div>
      </div>
    </main>
  );
}
