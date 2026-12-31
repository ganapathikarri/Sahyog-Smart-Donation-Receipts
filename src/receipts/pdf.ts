import type { jsPDF } from 'jspdf';
import type { Donation, Organisation, TemplateId } from '../lib/types';
import { toModel, type ReceiptModel } from './model';
import { layoutReceipt } from './templates';
import type { FontKey, Prim } from './sheet';

export async function buildPdf(model: ReceiptModel, template: TemplateId): Promise<jsPDF> {
  const [{ jsPDF: PDF, GState }, { PDF_FONTS }] = await Promise.all([import('jspdf'), import('./pdfFonts')]);
  const doc = new PDF({ unit: 'mm', format: 'a4', compress: true });
  const prims = layoutReceipt(template, model);

  for (const f of new Set(prims.flatMap((p) => (p.k === 'text' ? [p.f] : [])))) {
    doc.addFileToVFS(`${f}.ttf`, PDF_FONTS[f as FontKey].split(',')[1]);
    doc.addFont(`${f}.ttf`, f, 'normal');
  }
  doc.setProperties({ title: `Donation receipt ${model.no} (demo)`, author: model.org.name, subject: 'DEMO ONLY: synthetic data', creator: 'SAHYOG demo' });
  for (const p of prims) paint(doc, p, GState);
  return doc;
}

function paint(doc: jsPDF, p: Prim, GState: typeof import('jspdf').GState) {
  const style = (fill?: string, stroke?: string, sw?: number) => {
    if (fill) doc.setFillColor(fill);
    if (stroke) { doc.setDrawColor(stroke); doc.setLineWidth(sw ?? 0.2); }
    return fill && stroke ? 'FD' : fill ? 'F' : 'S';
  };
  switch (p.k) {
    case 'rect': {
      const st = style(p.fill, p.stroke, p.sw);
      if (p.r) doc.roundedRect(p.x, p.y, p.w, p.h, p.r, p.r, st); else doc.rect(p.x, p.y, p.w, p.h, st);
      break;
    }
    case 'line':
      style(undefined, p.stroke, p.sw);
      doc.setLineDashPattern(p.dash ?? [], 0);
      doc.line(p.x1, p.y1, p.x2, p.y2);
      doc.setLineDashPattern([], 0);
      break;
    case 'circle': doc.circle(p.x, p.y, p.r, style(p.fill, p.stroke, p.sw)); break;
    case 'poly': {
      const [first, ...rest] = p.pts;
      doc.lines(rest.map(([x, y], i) => [x - p.pts[i][0], y - p.pts[i][1]]), first[0], first[1], [1, 1], style(p.fill, p.stroke, p.sw), p.closed ?? false);
      break;
    }
    case 'image': doc.addImage(p.href, 'PNG', p.x, p.y, p.w, p.h, undefined, 'FAST'); break;
    case 'text':
      doc.setFont(p.f, 'normal');
      doc.setFontSize(p.size);
      doc.setTextColor(p.c);
      if (p.op) { doc.saveGraphicsState(); doc.setGState(new GState({ opacity: p.op })); }
      doc.text(p.s, p.x, p.y, p.angle ? { angle: p.angle } : undefined);
      if (p.op) doc.restoreGraphicsState();
  }
}

export async function downloadPdf(d: Donation, org: Organisation) {
  const doc = await buildPdf(toModel(d, org), d.template);
  const name = `${d.receiptNo}${d.status === 'VOID' ? '-VOID' : ''}.pdf`;
  doc.save(name);
  return name;
}
