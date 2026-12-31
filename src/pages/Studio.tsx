import { Ban, Check, CircleCheck, Download, FilePlus2, Printer, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Paper, VoidDialog, getPdf, printLabel, printReceipt } from '../components/actions';
import { attempt, toast } from '../components/toast';
import { Button, Card, DemoTag, Empty, Field, PageHeader, StatusPill, TypePill, cx, inputCls } from '../components/ui';
import { fmtDate, money } from '../lib/format';
import { formatSerial } from '../lib/receiptNumber';
import { saveOrg, setReceiptTemplate, useStore } from '../lib/store';
import { MODES, type TemplateId } from '../lib/types';
import { toModel } from '../receipts/model';
import { ReceiptSvg } from '../receipts/ReceiptSvg';
import { TEMPLATES } from '../receipts/templates';

export default function Studio() {
  const { donations, org, lastSerial } = useStore();
  const { id } = useParams();
  const nav = useNavigate();
  const issued = (useLocation().state as { issued?: boolean } | null)?.issued;
  const [voiding, setVoiding] = useState(false);
  const list = useMemo(() => [...donations].sort((a, b) => b.serial - a.serial), [donations]);
  const d = list.find((x) => x.id === id) ?? (id ? undefined : list[0]);
  const model = useMemo(() => (d ? toModel(d, org) : null), [d, org]);

  if (!d || !model) return (
    <><PageHeader title="Receipt studio" /><Card><Empty title={id ? 'That receipt is not in this browser' : 'No receipts yet'}><Link to="/receipts" className="font-semibold text-blue-600 hover:underline">See all receipts</Link></Empty></Card></>
  );

  const pick = (t: TemplateId) => attempt(() => setReceiptTemplate(d.id, t));
  const design = TEMPLATES.find((t) => t.id === d.template)!;

  return (
    <>
      {issued && d.status === 'ISSUED' && (
        <div role="status" className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg bg-slate-900 px-5 py-4 text-white">
          <CircleCheck size={26} className="text-teal-400" aria-hidden />
          <div className="flex-1">
            <p className="font-display text-xl leading-tight font-semibold">Receipt {d.receiptNo} is issued</p>
            <p className="text-sm text-slate-300">{money(d.amount)} from {d.donorName}. The next serial is {formatSerial(lastSerial + 1)}.</p>
          </div>
          <Link to="/donations/new" className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-500 px-3.5 text-sm font-semibold hover:bg-slate-800"><FilePlus2 size={16} aria-hidden />Add another donation</Link>
        </div>
      )}
      <PageHeader title="Receipt studio" note="Pick a receipt, choose its design, then download or print it." />

      <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-6 lg:sticky lg:top-28">
          <Card>
            <Field label="Receipt">
              {(a) => <select {...a} className={inputCls} value={d.id} onChange={(e) => nav(`/studio/${e.target.value}`)}>{list.map((x) => <option key={x.id} value={x.id}>{x.receiptNo}, {x.donorName}{x.status === 'VOID' ? ' (void)' : ''}</option>)}</select>}
            </Field>
            <div className="mt-4 flex items-center gap-2"><StatusPill d={d} /><TypePill type={d.type} /><span className="ml-auto font-display text-xl font-semibold tabular-nums">{money(d.amount)}</span></div>
            <p className="mt-2 text-[13px] text-slate-500">
              {fmtDate(d.donationDate)}, {MODES[d.mode].label}. {d.printCount === 0 ? 'Not printed yet.' : `Printed ${d.printCount === 1 ? 'once' : `${d.printCount} times`}, last on ${fmtDate(d.lastPrintedAt!)}. Further prints are stamped as duplicates.`}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="primary" icon={Download} className="col-span-2" onClick={() => getPdf(d, org)}>Download PDF</Button>
              <Button variant="outline" icon={Printer} onClick={() => printReceipt(d)}>{printLabel(d)}</Button>
              <Button icon={Ban} disabled={d.status === 'VOID'} onClick={() => setVoiding(true)}>{d.status === 'VOID' ? 'Voided' : 'Void'}</Button>
            </div>
          </Card>

          <Card title="Design" note={design.note}>
            <div role="radiogroup" aria-label="Receipt design" className="grid grid-cols-3 gap-3">
              {TEMPLATES.map((t) => {
                const on = t.id === d.template;
                return (
                  <button key={t.id} type="button" role="radio" aria-checked={on} onClick={() => pick(t.id)} className="group text-left">
                    <span className={cx('relative block overflow-hidden rounded-sm border-2 bg-white transition-colors', on ? 'border-teal-600' : 'border-slate-200 group-hover:border-slate-400')}>
                      <ReceiptSvg model={model} template={t.id} className="pointer-events-none block w-full" label={`${t.name} design`} />
                      {on && <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-teal-600 text-white"><Check size={13} aria-hidden /></span>}
                    </span>
                    <span className={cx('mt-1 block text-[13px]', on ? 'font-semibold' : 'text-slate-600')}>{t.name}</span>
                  </button>
                );
              })}
            </div>
            <Button small icon={Star} className="mt-4 w-full" disabled={org.template === d.template} onClick={() => attempt(() => { saveOrg({ ...org, template: d.template }); toast(`New receipts will use the ${design.name} design.`); })}>
              {org.template === d.template ? `${design.name} is the default` : `Use ${design.name} for new receipts`}
            </Button>
          </Card>
          <p className="text-[13px] leading-relaxed text-slate-500"><DemoTag>80G demo only</DemoTag> The organisation, registration and 80G details are sample text and have not been verified.</p>
        </div>

        <div className="rounded-lg bg-slate-200 p-3 sm:p-8 max-lg:order-first"><Paper model={model} template={d.template} className="mx-auto max-w-[760px]" /></div>
      </div>
      {voiding && <VoidDialog d={d} onClose={() => setVoiding(false)} onReissue={(x) => nav('/donations/new', { state: { prefill: { from: x, full: true } } })} />}
    </>
  );
}
