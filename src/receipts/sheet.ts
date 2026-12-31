import metrics from './fontMetrics.json';

/**
 * A receipt is a list of drawing primitives on an A4 page, in millimetres.
 * ReceiptSvg draws the list on screen and for print; pdf.ts draws the same list with jsPDF.
 * One source for both, so the preview, the print-out and the PDF always match.
 */
export type FontKey = 'sans' | 'sansb' | 'serif' | 'serifb' | 'serifi' | 'disp';
export type Align = 'l' | 'c' | 'r';
export type Pt = [number, number];

export type Prim =
  | { k: 'rect'; x: number; y: number; w: number; h: number; fill?: string; stroke?: string; sw?: number; r?: number }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: string; sw: number; dash?: number[] }
  | { k: 'circle'; x: number; y: number; r: number; fill?: string; stroke?: string; sw?: number }
  | { k: 'poly'; pts: Pt[]; stroke?: string; sw?: number; fill?: string; closed?: boolean }
  /** x,y is the left end of the baseline; angle is anticlockwise degrees. */
  | { k: 'text'; x: number; y: number; s: string; f: FontKey; size: number; c: string; angle?: number; op?: number }
  | { k: 'image'; x: number; y: number; w: number; h: number; href: string };

export const PT = 0.352778; // 1 pt in mm
export const PAGE = { w: 210, h: 297 };

export function measure(s: string, f: FontKey, size: number) {
  const m = metrics[f] as Record<string, number>;
  let w = 0;
  for (const c of s) w += m[c] ?? 600;
  return (w / 1000) * size * PT;
}

export interface TextOpts { f?: FontKey; s?: number; c?: string; a?: Align; angle?: number; op?: number }
export interface ParaOpts extends TextOpts { lh?: number; max?: number }

export function wrap(s: string, w: number, f: FontKey, size: number, max = 99): string[] {
  max = Math.max(1, max);
  const lines: string[] = [];
  let cur = '';
  const push = () => { if (cur) lines.push(cur); cur = ''; };
  for (let word of s.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (measure(next, f, size) <= w) { cur = next; continue; }
    push();
    while (measure(word, f, size) > w) { // a single word wider than the column
      let n = word.length - 1;
      while (n > 1 && measure(word.slice(0, n), f, size) > w) n--;
      lines.push(word.slice(0, n));
      word = word.slice(n);
    }
    cur = word;
  }
  push();
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1];
  while (last && measure(last + '…', f, size) > w) last = last.slice(0, -1);
  kept[max - 1] = last.trimEnd() + '…';
  return kept;
}

export class Sheet {
  prims: Prim[] = [];

  rect(x: number, y: number, w: number, h: number, o: { fill?: string; stroke?: string; sw?: number; r?: number }) {
    this.prims.push({ k: 'rect', x, y, w, h, ...o });
  }
  line(x1: number, y1: number, x2: number, y2: number, stroke: string, sw = 0.2, dash?: number[]) {
    this.prims.push({ k: 'line', x1, y1, x2, y2, stroke, sw, dash });
  }
  circle(x: number, y: number, r: number, o: { fill?: string; stroke?: string; sw?: number }) {
    this.prims.push({ k: 'circle', x, y, r, ...o });
  }
  poly(pts: Pt[], o: { stroke?: string; sw?: number; fill?: string; closed?: boolean }) {
    this.prims.push({ k: 'poly', pts, ...o });
  }

  text(s: string, x: number, y: number, { f = 'sans', s: size = 9, c = '#0F172A', a = 'l', angle, op }: TextOpts = {}) {
    if (!s) return;
    const w = a === 'l' ? 0 : measure(s, f, size) * (a === 'c' ? 0.5 : 1);
    const t = ((angle ?? 0) * Math.PI) / 180;
    this.prims.push({ k: 'text', s, x: x - w * Math.cos(t), y: y + w * Math.sin(t), f, size, c, angle, op });
  }
  /** One line, shrunk until it fits. */
  fit(s: string, x: number, y: number, w: number, o: TextOpts & { min?: number } = {}) {
    const f = o.f ?? 'sans';
    let size = o.s ?? 9;
    const min = o.min ?? size * 0.6;
    while (size > min && measure(s, f, size) > w) size -= 0.25;
    this.text(wrap(s, w, f, size, 1)[0] ?? '', x, y, { ...o, s: size });
    return size;
  }
  /** Wrapped text. Returns the baseline below the last line. */
  para(s: string, x: number, y: number, w: number, o: ParaOpts = {}) {
    const { f = 'sans', s: size = 9, lh = 1.4, max } = o;
    const step = size * PT * lh;
    for (const l of wrap(s, w, f, size, max)) { this.text(l, x, y, o); y += step; }
    return y;
  }
  /** Image scaled to fit inside a box, keeping its proportions. */
  image(img: { dataUrl: string; w: number; h: number }, x: number, y: number, w: number, h: number, a: Align = 'c') {
    const k = Math.min(w / img.w, h / img.h);
    const iw = img.w * k, ih = img.h * k;
    this.prims.push({ k: 'image', href: img.dataUrl, w: iw, h: ih, y: y + (h - ih) / 2, x: a === 'l' ? x : a === 'r' ? x + w - iw : x + (w - iw) / 2 });
  }
}
