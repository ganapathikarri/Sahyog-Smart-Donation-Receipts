import type { TemplateId } from '../lib/types';
import type { ReceiptModel } from './model';
import { PAGE, PT, Sheet, measure, wrap, type Align, type FontKey, type Prim, type Pt } from './sheet';

const NAVY = '#0F172A', CORP = '#163A59', TEAL = '#0D9488', TEAL7 = '#0F766E', TINT = '#E6F7F5', INDIGO = '#3B5BDB';
const MUTE = '#64748B', LINE = '#E2E8F0', RULE = '#CBD5E1', WHITE = '#FFFFFF', AMBER = '#B45309', AMBERBG = '#FFFBEB', AMBERLN = '#FDE68A';

export const TEMPLATES: { id: TemplateId; name: string; note: string }[] = [
  { id: 'corporate', name: 'Corporate', note: 'Navy section bars, full donor details' },
  { id: 'ledger', name: 'Ledger', note: 'Receipt-book wording on ruled lines' },
  { id: 'certificate', name: 'Certificate', note: 'Engraved border, for corpus donors' },
  { id: 'panel', name: 'Side panel', note: 'Amount and issuer on a navy column' },
  { id: 'counterfoil', name: 'Counterfoil', note: 'Donor copy with tear-off office copy' },
];

/* ---------- shared pieces ---------- */

/** Default mark: two circles working together. Replaced by the uploaded logo when there is one. */
function logo(s: Sheet, m: ReceiptModel, x: number, y: number, size: number, a: Align = 'l', wide = size * 1.6) {
  const left = a === 'l' ? x : a === 'c' ? x - size / 2 : x - size;
  if (m.org.logo) {
    s.image(m.org.logo, a === 'l' ? x : a === 'c' ? x - wide / 2 : x - wide, y, wide, size, a);
    return Math.min(wide, (m.org.logo.w / m.org.logo.h) * size);
  }
  const r = size * 0.3, cy = y + size / 2, cx = left + size / 2, d = size * 0.16;
  s.circle(cx - d, cy, r, { fill: TEAL });
  s.circle(cx + d, cy, r, { fill: INDIGO });
  const half = Math.acos(d / r), lens: Pt[] = [];
  for (let i = -12; i <= 12; i++) { const t = (half * i) / 12; lens.push([cx - d + r * Math.cos(t), cy + r * Math.sin(t)]); }
  for (let i = -12; i <= 12; i++) { const t = Math.PI + (half * i) / 12; lens.push([cx + d + r * Math.cos(t), cy + r * Math.sin(t)]); }
  s.poly(lens, { fill: WHITE, closed: true });
  return size;
}

function demoStrip(s: Sheet, x: number, w: number, y: number) {
  s.rect(x, y, w, 7.4, { fill: AMBERBG, stroke: AMBERLN, sw: 0.25 });
  s.fit('DEMO ONLY. Synthetic data. Not a valid donation receipt or tax document.', x + w / 2, y + 4.8, w - 6, { f: 'sansb', s: 8, c: AMBER, a: 'c', min: 5 });
}

function taxBox(s: Sheet, m: ReceiptModel, x: number, y: number, w: number, o: { f?: FontKey; fb?: FontKey } = {}) {
  const f = o.f ?? 'sans', fb = o.fb ?? 'sansb';
  const lines = wrap(m.tax, w - 10, f, 8, 4);
  const h = 11 + lines.length * 4;
  s.rect(x, y, w, h, { fill: TINT });
  s.rect(x, y, 1.2, h, { fill: TEAL });
  s.text('80G information', x + 5, y + 6, { f: fb, s: 9, c: TEAL7 });
  const tag = 'DEMO ONLY, unverified', tw = measure(tag, 'sansb', 7) + 4;
  s.rect(x + w - tw - 4, y + 2.6, tw, 4.8, { fill: AMBERBG, stroke: AMBERLN, sw: 0.2, r: 0.8 });
  s.text(tag, x + w - tw / 2 - 4, y + 6, { f: 'sansb', s: 7, c: AMBER, a: 'c' });
  lines.forEach((l, i) => s.text(l, x + 5, y + 11 + i * 4, { f, s: 8, c: '#334155' }));
  return y + h;
}

function signature(s: Sheet, m: ReceiptModel, x: number, y: number, w: number, o: { f?: FontKey; fb?: FontKey; c?: string } = {}) {
  if (m.org.signature) s.image(m.org.signature, x, y - 15, w, 14);
  s.line(x, y, x + w, y, RULE, 0.3);
  s.fit(m.org.signatoryName || 'Authorised signatory', x + w / 2, y + 5, w, { f: o.fb ?? 'sansb', s: 9.5, a: 'c', c: o.c });
  s.fit(m.org.signatoryTitle, x + w / 2, y + 9.4, w, { f: o.f ?? 'sans', s: 8, c: MUTE, a: 'c' });
  s.fit(`For ${m.org.name}`, x + w / 2, y + 13.4, w, { f: o.f ?? 'sans', s: 7.5, c: MUTE, a: 'c', min: 5.5 });
}

/** Largest size at which the text fits in the given number of lines. */
function sizeFor(t: string, w: number, f: FontKey, size: number, lines: number, min = 9) {
  while (size > min && wrap(t, w, f, size).length > lines) size -= 0.5;
  return size;
}

const contactLine = (m: ReceiptModel) => [m.org.phone, m.org.email, m.org.website].filter(Boolean).join('  |  ');
const orgPan = (m: ReceiptModel) => (m.org.pan ? `PAN ${m.org.pan} (demo)` : '');

function voidMark(s: Sheet, m: ReceiptModel, cx = PAGE.w / 2, cy = 160, size = 190) {
  if (!m.voided) return;
  s.text('VOID', cx, cy, { f: 'disp', s: size, c: '#B91C1C', a: 'c', angle: 32, op: 0.2 });
  const w = measure(m.voidNote, 'sansb', 9) > 172 ? 182 : measure(m.voidNote, 'sansb', 9) + 10;
  s.rect(cx - w / 2, 1.2, w, 7, { fill: '#B91C1C' });
  s.fit(m.voidNote, cx, 5.9, w - 6, { f: 'sansb', s: 9, c: WHITE, a: 'c' });
}

/* ---------- 1. Corporate ---------- */

function corporate(s: Sheet, m: ReceiptModel) {
  const L = 14, R = 196, W = R - L;
  s.rect(0, 0, 210, 3, { fill: CORP });
  s.rect(0, 3, 210, 0.9, { fill: TEAL });

  const lw = logo(s, m, L, 13, 22);
  const tx = L + lw + 5, tw = 128 - tx;
  let y = 19;
  y = s.para(m.org.name, tx, y, tw, { f: 'disp', s: sizeFor(m.org.name, tw, 'disp', 17, 2), c: CORP, lh: 1.05, max: 2 }) - 1;
  y = s.para(m.org.address, tx, y, tw, { s: 8, c: MUTE, max: 2 });
  y = s.para(contactLine(m), tx, y, tw, { s: 8, c: MUTE, max: 2 });
  s.text(orgPan(m), tx, y, { s: 8, c: MUTE });

  s.text('Donation receipt', R, 19, { f: 'disp', s: 15, c: NAVY, a: 'r' });
  s.text(m.no, R, 27, { f: 'sansb', s: 13, c: TEAL7, a: 'r' });
  s.text(m.copy, R, 32.5, { s: 7.5, c: MUTE, a: 'r' });
  y = Math.max(y + 5, 45);

  const bar = (t: string) => { s.rect(L, y, W, 7.5, { fill: CORP }); s.text(t, L + 4, y + 5.1, { f: 'sansb', s: 9.5, c: WHITE }); y += 7.5; };
  const cells = (rows: [string, string][][]) => {
    for (const row of rows) {
      const cw = W / row.length;
      const wrapped = row.map(([, v]) => wrap(v, cw - 8, 'sansb', 10, 3));
      const h = 11 + Math.max(...wrapped.map((l) => l.length)) * 4.6 - 1.2;
      row.forEach(([k], i) => {
        const x = L + i * cw;
        s.text(k, x + 4, y + 5, { s: 8, c: MUTE });
        wrapped[i].forEach((l, n) => s.text(l, x + 4, y + 10.2 + n * 4.6, { f: 'sansb', s: 10 }));
        if (i) s.line(x, y, x, y + h, LINE);
      });
      s.rect(L, y, W, h, { stroke: LINE, sw: 0.25 });
      y += h;
    }
    y += 5;
  };

  bar('Receipt details');
  cells([[['Receipt number', m.no], ['Receipt issued', m.issued], ['Donation date', m.date]]]);
  bar('Donor details');
  cells([[['Donor name', m.name], ['PAN', m.pan]], [['Mobile', m.mobile], ['Email', m.email]], [['Address', m.address]]]);
  bar('Donation details');
  cells([[['Donation type', m.type], ['Payment mode', m.mode], ['Transaction reference', m.reference]]]);

  s.rect(L, y, W, 23, { fill: TINT, stroke: '#99D9D2', sw: 0.3 });
  s.text('Amount received', L + 5, y + 7, { s: 8.5, c: TEAL7 });
  const aw = measure(m.amount, 'disp', 24);
  s.text(m.amount, L + 5, y + 17.6, { f: 'disp', s: 24, c: TEAL7 });
  const wx = Math.max(L + aw + 14, 90);
  s.text('In words', wx, y + 7, { s: 8.5, c: TEAL7 });
  s.para(m.words, wx, y + 12.6, R - wx - 5, { f: 'sansb', s: 10, max: 3, lh: 1.25 });
  y = taxBox(s, m, L, y + 28, W);

  signature(s, m, 134, Math.max(y + 23, 247), 62);
  s.para(m.org.footer, L, Math.max(y + 23, 247), 105, { s: 8.5, c: MUTE, max: 4 });
  demoStrip(s, L, W, 281);
  voidMark(s, m);
}

/* ---------- 2. Ledger ---------- */

function ledger(s: Sheet, m: ReceiptModel) {
  s.rect(9, 9, 192, 279, { stroke: CORP, sw: 0.9 });
  s.rect(11.2, 11.2, 187.6, 274.6, { stroke: CORP, sw: 0.25 });
  const L = 22, R = 188, C = 105;

  logo(s, m, C, 17, 19, 'c');
  let y = s.para(m.org.name, C, 45, 160, { f: 'serifb', s: 21, c: CORP, a: 'c', lh: 1.1, max: 2 });
  y = s.para(m.org.address, C, y - 1.5, 150, { f: 'serif', s: 9.5, c: '#475569', a: 'c', max: 2 });
  y = s.para(contactLine(m), C, y, 160, { f: 'serif', s: 9.5, c: '#475569', a: 'c', max: 1 });
  y = s.para(orgPan(m), C, y, 160, { f: 'serif', s: 9.5, c: '#475569', a: 'c' });
  y += 1;
  s.line(11.2, y, 198.8, y, CORP, 0.25);
  s.line(11.2, y + 1, 198.8, y + 1, CORP, 0.25);

  y += 13;
  s.text('No.', L, y, { f: 'serif', s: 12 });
  s.text(m.no, L + 9, y, { f: 'serifb', s: 15, c: '#B91C1C' });
  s.text('Donation receipt', C, y, { f: 'serifi', s: 17, c: CORP, a: 'c' });
  s.text(m.date, R, y, { f: 'serifb', s: 12, a: 'r' });
  s.text('Date', R - measure(m.date, 'serifb', 12) - 3, y, { f: 'serif', s: 12, a: 'r' });
  s.text(m.copy, C, y + 6, { f: 'serif', s: 8.5, c: MUTE, a: 'c' });
  y += 22;

  /** Printed words, then the handwritten part on a rule. Long values run on to more rules. */
  const runs = (label: string, value: string) => {
    const vx = L + measure(label, 'serif', 12) + 3;
    const head = wrap(value, R - vx - 2, 'serifi', 13.5)[0] ?? '';
    const rest = value.slice(head.length).trim();
    return 1 + (rest ? wrap(rest, R - L - 2, 'serifi', 13.5, 2).length : 0);
  };
  const rows = 4 + runs('Received with thanks from', m.name) + runs('of', m.address) + runs('the sum of', m.words);
  const step = Math.min(11.5, (191 - y) / rows); // long details close the lines up so the page never overflows
  const filled = (label: string, value: string, x0 = L, x1 = R, max = 3) => {
    s.text(label, x0, y, { f: 'serif', s: 12 });
    const vx = x0 + measure(label, 'serif', 12) + 3;
    if (max === 1) {
      s.line(vx, y + 1.6, x1, y + 1.6, RULE, 0.25);
      s.fit(value, vx + 1, y, x1 - vx - 2, { f: 'serifi', s: 13.5, c: NAVY, min: 7 });
      return;
    }
    const first = wrap(value, x1 - vx - 2, 'serifi', 13.5);
    const head = first[0] ?? '';
    s.line(vx, y + 1.6, x1, y + 1.6, RULE, 0.25);
    s.text(head, vx + 1, y, { f: 'serifi', s: 13.5, c: NAVY });
    const rest = value.slice(head.length).trim();
    if (rest) wrap(rest, x1 - x0 - 2, 'serifi', 13.5, max - 1).forEach((l) => {
      y += step; s.line(x0, y + 1.6, x1, y + 1.6, RULE, 0.25); s.text(l, x0 + 1, y, { f: 'serifi', s: 13.5, c: NAVY });
    });
  };
  filled('Received with thanks from', m.name); y += step;
  filled('of', m.address); y += step;
  filled('the sum of', m.words); y += step;
  filled('by', m.mode, L, 88); filled('reference', m.reference, 92, R, 1); y += step;
  filled('towards', m.corpus ? 'the corpus fund (Corpus donation)' : 'general activities (General donation)'); y += step;
  filled('PAN', m.pan, L, 88); filled('Mobile', m.mobile, 92, R, 1); y += step;
  filled('Email', m.email, L, R, 1); y += 11;

  const aw = Math.max(measure(m.amount, 'serifb', 22) + 14, 62);
  s.rect(L, y, aw, 16, { stroke: CORP, sw: 0.7 });
  s.rect(L + 1.2, y + 1.2, aw - 2.4, 13.6, { stroke: CORP, sw: 0.2 });
  s.text(m.amount, L + aw / 2, y + 10.8, { f: 'serifb', s: 22, c: CORP, a: 'c' });
  signature(s, m, 128, y + 13, 60, { f: 'serif', fb: 'serifb' });
  y = taxBox(s, m, L, Math.max(y + 32, 236), R - L, { f: 'serif', fb: 'serifb' });
  s.para(m.org.footer, C, Math.min(y + 6, 270), 160, { f: 'serifi', s: 10, c: '#475569', a: 'c', max: 1 });
  demoStrip(s, L, R - L, 274.6);
  voidMark(s, m);
}

/* ---------- 3. Certificate ---------- */

/** Rosette in the manner of engraved security printing. */
function rosette(s: Sheet, cx: number, cy: number, r: number, petals: number, c: string, sw = 0.12) {
  for (const [k, amp] of [[0.62, 0.34], [0.8, 0.18]] as const) {
    for (const ph of [0, Math.PI]) {
      const pts: Pt[] = [];
      for (let i = 0; i <= 260; i++) {
        const t = (i / 260) * Math.PI * 2, q = r * (k + amp * Math.sin(petals * t + ph) * 0.9);
        pts.push([cx + q * Math.cos(t), cy + q * Math.sin(t)]);
      }
      s.poly(pts, { stroke: c, sw, closed: true });
    }
  }
}

function guilloche(s: Sheet, x: number, y: number, w: number, h: number, amp: number) {
  const run = (len: number, waves: number, at: (d: number, o: number) => Pt) => {
    for (const [ph, a, c] of [[0, 1, TEAL], [Math.PI, 1, TEAL], [Math.PI / 2, 0.75, CORP], [-Math.PI / 2, 0.75, CORP], [0, 0.35, INDIGO], [Math.PI, 0.35, INDIGO]] as const) {
      const pts: Pt[] = [];
      const n = waves * 10;
      for (let i = 0; i <= n; i++) pts.push(at((len * i) / n, amp * a * Math.sin((i / n) * waves * 2 * Math.PI + ph)));
      s.poly(pts, { stroke: c, sw: 0.14 });
    }
  };
  run(w, 24, (d, o) => [x + d, y + o]);
  run(w, 24, (d, o) => [x + d, y + h + o]);
  run(h, 35, (d, o) => [x + o, y + d]);
  run(h, 35, (d, o) => [x + w + o, y + d]);
}

function certificate(s: Sheet, m: ReceiptModel) {
  const C = 105, x = 14, y0 = 14, w = 182, h = 269;
  guilloche(s, x + 8, y0, w - 16, h, 3.2);
  // side bands sit on the outer frame line
  s.rect(x - 5, y0 - 5, w + 10, h + 10, { stroke: CORP, sw: 0.5 });
  s.rect(x + 8 + 4.6, y0 + 4.6, w - 16 - 9.2, h - 9.2, { stroke: CORP, sw: 0.25 });
  for (const [cx, cy] of [[x + 8, y0], [x + w - 8, y0], [x + 8, y0 + h], [x + w - 8, y0 + h]]) {
    s.circle(cx, cy, 8, { fill: WHITE });
    rosette(s, cx, cy, 8, 9, TEAL); s.circle(cx, cy, 2, { stroke: CORP, sw: 0.25 });
  }

  logo(s, m, C, 28, 19, 'c');
  let y = s.para(m.org.name, C, 55, 140, { f: 'serifb', s: 15, c: CORP, a: 'c', lh: 1.15, max: 2 });
  y = s.para(m.org.address, C, y - 0.5, 130, { f: 'serif', s: 8.5, c: MUTE, a: 'c', max: 2 });
  y = s.para(contactLine(m), C, y, 138, { f: 'serif', s: 8.5, c: MUTE, a: 'c', max: 1 });
  s.text(orgPan(m), C, y, { f: 'serif', s: 8.5, c: MUTE, a: 'c' });

  s.text('Certificate of donation', C, 88, { f: 'serif', s: 29, c: NAVY, a: 'c' });
  s.text('presented with gratitude to', C, 100, { f: 'serifi', s: 13, c: '#475569', a: 'c' });
  if (measure(m.name, 'serifi', 18) <= 136) s.fit(m.name, C, 115, 136, { f: 'serifi', s: 28, c: TEAL7, a: 'c' });
  else s.para(m.name, C, 109, 138, { f: 'serifi', s: sizeFor(m.name, 138, 'serifi', 18, 2), c: TEAL7, a: 'c', max: 2, lh: 1.15 });
  s.line(50, 119.5, 160, 119.5, RULE, 0.3);
  y = s.para(m.address, C, 125, 130, { f: 'serif', s: 9, c: MUTE, a: 'c', max: 3, lh: 1.3 });
  s.text(m.corpus ? 'for a contribution to the corpus fund of' : 'for a general donation of', C, 141, { f: 'serifi', s: 13, c: '#475569', a: 'c' });
  s.text(m.amount, C, 156, { f: 'serifb', s: 30, c: NAVY, a: 'c' });
  s.para(m.words, C, 164, 125, { f: 'serif', s: 11, c: '#334155', a: 'c', max: 2, lh: 1.3 });

  const X = 32, W = 146;
  y = 178;
  const items: [string, string][] = [['Receipt number', m.no], ['Donation date', m.date], ['Payment mode', m.mode], ['Reference', m.reference], ['PAN', m.pan], ['Mobile', m.mobile]];
  s.line(X, y - 5, X + W, y - 5, CORP, 0.25);
  items.forEach(([k, v], i) => {
    const cx = X + (i % 3) * (W / 3), cy = y + Math.floor(i / 3) * 11;
    s.text(k, cx, cy, { f: 'serif', s: 8, c: MUTE });
    s.fit(v, cx, cy + 4.8, W / 3 - 4, { f: 'serifb', s: 10.5, min: 6 });
  });
  s.line(X, y + 20, X + W, y + 20, CORP, 0.25);
  y = taxBox(s, m, X, y + 24, W, { f: 'serif', fb: 'serifb' });

  rosette(s, 50, 248, 13, 14, CORP); rosette(s, 50, 248, 9, 9, TEAL);
  s.circle(50, 248, 5.6, { fill: WHITE, stroke: CORP, sw: 0.3 });
  s.text('DEMO', 50, 249.2, { f: 'sansb', s: 7.5, c: AMBER, a: 'c' });
  s.para(m.org.footer, 70, 246, 44, { f: 'serifi', s: 8.5, c: MUTE, max: 4, lh: 1.25 });
  signature(s, m, 122, 248, 56, { f: 'serif', fb: 'serifb' });
  s.text(m.copy, C, 267.6, { f: 'serif', s: 8, c: MUTE, a: 'c' });
  demoStrip(s, X, W, 269.6);
  voidMark(s, m, C, 165, 170);
}

/* ---------- 4. Side panel ---------- */

function panel(s: Sheet, m: ReceiptModel) {
  const P = 68, X = 80, R = 198, W = R - X, PW = P - 20;
  s.rect(0, 0, P, 297, { fill: NAVY });
  s.rect(P, 0, 1.6, 297, { fill: TEAL });
  s.rect(10, 14, 24, 24, { fill: WHITE, r: 2 });
  if (m.org.logo) s.image(m.org.logo, 12, 16, 20, 20); else logo(s, m, 11, 15, 22);

  let y = s.para(m.org.name, 10, 50, PW, { f: 'disp', s: 16, c: WHITE, lh: 1.1, max: 4 }) + 2;
  y = s.para(m.org.address, 10, y, PW, { s: 8.5, c: '#CBD5E1', max: 5 }) + 2;
  for (const t of [m.org.phone, m.org.email, m.org.website, orgPan(m)]) if (t) { s.fit(t, 10, y, PW, { s: 8.5, c: '#CBD5E1', min: 5 }); y += 4.8; }

  s.line(10, 128, P - 10, 128, '#334155', 0.3);
  s.text('Amount received', 10, 137, { s: 9, c: '#5EEAD4' });
  s.fit(m.amount, 10, 148, PW, { f: 'disp', s: 25, c: WHITE, min: 10 });
  y = s.para(m.words, 10, 156, PW, { s: 9, c: '#CBD5E1', max: 6 });
  s.line(10, y + 2, P - 10, y + 2, '#334155', 0.3);
  s.text('Receipt number', 10, y + 11, { s: 9, c: '#5EEAD4' });
  s.fit(m.no, 10, y + 19, PW, { f: 'disp', s: 19, c: WHITE });
  s.para(m.copy, 10, y + 25, PW, { s: 7.5, c: '#94A3B8', max: 3 });

  s.text('Donation receipt', X, 27, { f: 'disp', s: 25, c: NAVY });
  y = s.para(`Thank you, ${m.name}. Your ${m.corpus ? 'corpus' : 'general'} donation is recorded below.`, X, 36, W, { s: 10.5, c: '#475569', max: 3 });
  y = Math.max(y + 5, 52);
  for (const [k, v] of [['Donor', m.name], ['Address', m.address], ['PAN', m.pan], ['Mobile', m.mobile], ['Email', m.email], ['Donation date', m.date], ['Receipt issued', m.issued], ['Donation type', m.type], ['Payment mode', m.mode], ['Reference', m.reference]] as [string, string][]) {
    const lines = wrap(v, W - 40, 'sansb', 10, 5);
    s.line(X, y, R, y, LINE, 0.25);
    s.text(k, X, y + 7, { s: 9, c: MUTE });
    lines.forEach((l, i) => s.text(l, X + 40, y + 7 + i * 4.8, { f: 'sansb', s: 10 }));
    y += 11 + (lines.length - 1) * 4.8;
  }
  s.line(X, y, R, y, LINE, 0.25);
  y = taxBox(s, m, X, y + 6, W);
  signature(s, m, R - 60, Math.max(y + 25, 238), 60);
  s.para(m.org.footer, X, Math.max(y + 43, 262), W, { s: 8.5, c: MUTE, max: 2 });
  demoStrip(s, X, W, 281);
  voidMark(s, m, 122, 165, 170);
}

/* ---------- 5. Counterfoil ---------- */

function counterfoil(s: Sheet, m: ReceiptModel) {
  const L = 14, R = 196, W = R - L, cut = 208;
  s.rect(0, 0, 210, 36, { fill: TEAL7 });
  s.rect(L, 8, 20, 20, { fill: WHITE, r: 2 });
  if (m.org.logo) s.image(m.org.logo, L + 1.5, 9.5, 17, 17); else logo(s, m, L + 0.5, 8.5, 19);
  let y = s.para(m.org.name, 40, 15.5, 100, { f: 'disp', s: sizeFor(m.org.name, 100, 'disp', 17, 2), c: WHITE, lh: 1, max: 2 });
  y = s.para(m.org.address, 40, y - 0.6, 100, { s: 8, c: WHITE, max: 1 });
  s.fit([contactLine(m), orgPan(m)].filter(Boolean).join('  |  '), 40, y, 112, { s: 8, c: WHITE, min: 6 });
  s.text('Donation receipt', R, 16, { f: 'disp', s: 14, c: WHITE, a: 'r' });
  s.text(m.copy.startsWith('Dup') ? 'Duplicate copy' : m.preview ? 'Preview' : 'Donor copy', R, 22, { s: 9, c: WHITE, a: 'r' });

  // The number, taken apart: bank, category, global serial.
  y = 44;
  const boxes: [string, string, string, number][] = [[m.codes[0], m.mode, CORP, 26], [m.codes[1], m.type, m.corpus ? INDIGO : TEAL, 26], [m.codes[2], 'Global serial', NAVY, 38]];
  let bx = L;
  for (const [code, label, c, bw] of boxes) {
    s.rect(bx, y, bw, 15, { stroke: c, sw: 0.5, r: 1.2 });
    s.text(code, bx + bw / 2, y + 10.4, { f: 'disp', s: 21, c, a: 'c' });
    s.fit(label, bx + bw / 2, y + 19.6, bw, { s: 7.5, c: MUTE, a: 'c' });
    bx += bw + 4;
  }
  s.text('Amount received', R, y + 3, { s: 8.5, c: MUTE, a: 'r' });
  s.text(m.amount, R, y + 13, { f: 'disp', s: 25, c: TEAL7, a: 'r' });
  y = 70;
  s.rect(L, y, W, 9, { fill: TINT });
  s.fit(m.words, L + 4, y + 6, W - 8, { f: 'sansb', s: 9.5, c: TEAL7, min: 6 });
  y += 16;
  const pair = (a: [string, string], b?: [string, string], one = false) => {
    const cw = b ? W / 2 - 6 : W;
    let deep = 1;
    [a, b].forEach((it, i) => {
      if (!it) return;
      const x = L + i * (W / 2);
      s.text(it[0], x, y, { s: 8, c: MUTE });
      if (one) { s.fit(it[1], x, y + 5, cw, { f: 'sansb', s: 10, min: 5.5 }); return; }
      const lines = wrap(it[1], cw, 'sansb', 10, 2);
      lines.forEach((l, n) => s.text(l, x, y + 5 + n * 4.5, { f: 'sansb', s: 10 }));
      deep = Math.max(deep, lines.length);
    });
    y += 7.6 + (deep - 1) * 4.5;
    s.line(L, y, R, y, LINE, 0.25);
    y += 5.6;
  };
  pair(['Received from', m.name], ['PAN', m.pan]);
  pair(['Address', m.address]);
  pair(['Mobile', m.mobile], ['Email', m.email]);
  pair(['Donation date', m.date], ['Transaction reference', m.reference]);
  y = taxBox(s, m, L, y - 2, W);
  s.para(m.org.footer, L, y + 10, 100, { s: 8.5, c: MUTE, max: 3 });
  signature(s, m, 134, Math.min(Math.max(y + 16, 178), 182), 62);
  demoStrip(s, L, W, cut - 11.5);

  // Tear line
  s.line(4, cut, 206, cut, MUTE, 0.35, [2, 1.6]);
  const lab = 'Tear here. Office keeps the part below.', lw = measure(lab, 'sans', 7.5) + 6;
  s.rect(105 - lw / 2, cut - 2, lw, 4, { fill: WHITE });
  s.text(lab, 105, cut + 1, { s: 7.5, c: MUTE, a: 'c' });

  y = cut + 12;
  s.text('Office copy', L, y, { f: 'disp', s: 15, c: CORP });
  s.fit(m.org.name, L, y + 5, 90, { s: 8.5, c: MUTE });
  s.text(m.no, R, y, { f: 'disp', s: 17, c: NAVY, a: 'r' });
  s.text(m.date, R, y + 5, { s: 8.5, c: MUTE, a: 'r' });
  y += 10;
  s.line(L, y, R, y, CORP, 0.4);
  y += 7;
  pair(['Received from', m.name], ['Amount', m.amount], true);
  pair(['Payment mode and reference', `${m.mode}, ${m.reference}`], ['Donation type', m.type], true);
  pair(['PAN', m.pan], ['Mobile', m.mobile], true);
  s.line(134, 275, R, 275, RULE, 0.3);
  s.text('Received by (cashier)', 165, 279, { s: 8, c: MUTE, a: 'c' });
  s.text(m.preview ? 'Not issued yet' : `Issued ${m.issued}`, L, 279, { s: 8, c: MUTE });
  demoStrip(s, L, W, 284);
  voidMark(s, m, 105, 140, 160);
}

const DRAW: Record<TemplateId, (s: Sheet, m: ReceiptModel) => void> = { corporate, ledger, certificate, panel, counterfoil };

export function layoutReceipt(id: TemplateId, m: ReceiptModel): Prim[] {
  const s = new Sheet();
  s.rect(0, 0, PAGE.w, PAGE.h, { fill: WHITE });
  (DRAW[id] ?? corporate)(s, m);
  return s.prims;
}

export const fontMm = (pt: number) => pt * PT;
