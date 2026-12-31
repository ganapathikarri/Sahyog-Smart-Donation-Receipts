import type { StoredImage } from './types';

const OK = ['image/png', 'image/jpeg', 'image/webp'];

/** Resizes an upload and stores it as PNG, so it fits in localStorage and jsPDF can always embed it. */
export async function readImage(file: File): Promise<StoredImage> {
  if (!OK.includes(file.type)) throw new Error('Choose a PNG, JPG or WebP image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose an image smaller than 5 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { throw new Error('That image could not be opened. Try another file.'); }
    const k = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return { dataUrl: c.toDataURL('image/png'), w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}
