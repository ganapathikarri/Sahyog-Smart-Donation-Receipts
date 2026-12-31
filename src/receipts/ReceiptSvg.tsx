import { memo, useMemo } from 'react';
import type { TemplateId } from '../lib/types';
import type { ReceiptModel } from './model';
import { fontMm, layoutReceipt } from './templates';
import type { Prim } from './sheet';

const r = (n: number) => Math.round(n * 1000) / 1000;

function draw(p: Prim, i: number) {
  switch (p.k) {
    case 'rect': return <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.sw} />;
    case 'line': return <line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} stroke={p.stroke} strokeWidth={p.sw} strokeDasharray={p.dash?.join(' ')} />;
    case 'circle': return <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.sw} />;
    case 'poly': return <path key={i} d={'M' + p.pts.map(([x, y]) => `${r(x)} ${r(y)}`).join('L') + (p.closed ? 'Z' : '')} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.sw} />;
    case 'image': return <image key={i} x={p.x} y={p.y} width={p.w} height={p.h} href={p.href} preserveAspectRatio="none" />;
    case 'text': return (
      <text key={i} x={p.x} y={p.y} fill={p.c} fontSize={fontMm(p.size)} fontFamily={`r-${p.f}`} opacity={p.op} xmlSpace="preserve"
        style={{ fontKerning: 'none', fontVariantLigatures: 'none' }} transform={p.angle ? `rotate(${-p.angle} ${p.x} ${p.y})` : undefined}>{p.s}</text>
    );
  }
}

export const ReceiptSvg = memo(function ReceiptSvg({ model, template, className, label }: { model: ReceiptModel; template: TemplateId; className?: string; label?: string }) {
  const prims = useMemo(() => layoutReceipt(template, model), [template, model]);
  return (
    <svg viewBox="0 0 210 297" className={className} role="img" aria-label={label ?? `Receipt ${model.no} for ${model.name}, ${model.amount}`}>
      {prims.map(draw)}
    </svg>
  );
});
