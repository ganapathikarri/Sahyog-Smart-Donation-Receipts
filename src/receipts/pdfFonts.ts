// Loaded only when a PDF is made.
import disp from '../assets/fonts/receipt-disp.ttf?inline';
import sans from '../assets/fonts/receipt-sans.ttf?inline';
import sansb from '../assets/fonts/receipt-sansb.ttf?inline';
import serif from '../assets/fonts/receipt-serif.ttf?inline';
import serifb from '../assets/fonts/receipt-serifb.ttf?inline';
import serifi from '../assets/fonts/receipt-serifi.ttf?inline';
import type { FontKey } from './sheet';

export const PDF_FONTS: Record<FontKey, string> = { sans, sansb, serif, serifb, serifi, disp };
