// Bilder laden, verkleinern, freistellen und für die Anzeige bereithalten.
import { image } from './db.js';
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const toBuf = (c, type, q) => new Promise((ok, no) => c.toBlob(async b => b ? ok({ type: b.type, buf: await b.arrayBuffer() }) : no(new Error('Bild konnte nicht gespeichert werden')), type, q));

export async function loadPhoto(blob, max = 1400) { // berücksichtigt die Drehung aus der Kamera
  const url = URL.createObjectURL(blob), img = new Image(); img.src = url;
  try { await img.decode(); } catch { throw new Error('Dieses Bildformat lässt sich nicht öffnen.'); } finally { setTimeout(() => URL.revokeObjectURL(url), 1e4); }
  const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = canvas(Math.round(img.naturalWidth * s), Math.round(img.naturalHeight * s));
  c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height);
  return c;
}
export function workImage(photo, max = 480) {
  const s = Math.min(1, max / Math.max(photo.width, photo.height)), c = canvas(Math.max(8, Math.round(photo.width * s)), Math.max(8, Math.round(photo.height * s))), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(photo, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height);
}
export function alphaMask(img) { // bereits freigestelltes PNG: vorhandene Transparenz übernehmen
  const m = new Uint8Array(img.width * img.height); let clear = 0;
  for (let i = 0; i < m.length; i++) { m[i] = img.data[i * 4 + 3] > 128 ? 1 : 0; clear += 1 - m[i]; }
  return clear > m.length * 0.03 && clear < m.length * 0.98 ? m : null;
}
export function flatten(photo) { const x = photo.getContext('2d'); x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, photo.width, photo.height); x.globalCompositeOperation = 'source-over'; }

/** Weiche Kante in beliebiger Zielgröße. box: Ausschnitt in Arbeitspixeln */
export function cutout(photo, mask, w, h, out) {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return null;
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(w, x1 + 3); y1 = Math.min(h, y1 + 3);
  const bw = x1 - x0, bh = y1 - y0, s = Math.min(out / Math.max(bw, bh), photo.width / w), c = canvas(Math.max(1, Math.round(bw * s)), Math.max(1, Math.round(bh * s))), x = c.getContext('2d', { willReadFrequently: true }), k = photo.width / w, kh = photo.height / h;
  x.imageSmoothingQuality = 'high'; x.drawImage(photo, x0 * k, y0 * kh, bw * k, bh * kh, 0, 0, c.width, c.height);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, soft = new Float32Array(w * h);
  for (let y = y0; y < y1; y++) for (let X = x0; X < x1; X++) { let t = 0, n = 0; for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, X - 1); u <= Math.min(w - 1, X + 1); u++) { t += mask[v * w + u]; n++; } soft[y * w + X] = t / n; }
  for (let y = 0; y < c.height; y++) {
    const fy = Math.max(0, Math.min(h - 1.001, y0 + (y + 0.5) / s - 0.5)), iy = fy | 0, ty = fy - iy;
    for (let X = 0; X < c.width; X++) {
      const fx = Math.max(0, Math.min(w - 1.001, x0 + (X + 0.5) / s - 0.5)), ix = fx | 0, tx = fx - ix, p = iy * w + ix;
      const a = (soft[p] * (1 - tx) + soft[p + 1] * tx) * (1 - ty) + (soft[p + w] * (1 - tx) + soft[p + w + 1] * tx) * ty;
      d[(y * c.width + X) * 4 + 3] = 255 * Math.max(0, Math.min(1, (a - 0.58) * 3 + 0.5));
    }
  }
  x.putImageData(im, 0, 0); return c;
}
function shrink(c, max) { const s = Math.min(1, max / Math.max(c.width, c.height)), o = canvas(Math.max(1, Math.round(c.width * s)), Math.max(1, Math.round(c.height * s))), x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); return o; }

export const packMask = (m, w, h) => { const bits = new Uint8Array(Math.ceil(m.length / 8)); for (let i = 0; i < m.length; i++) if (m[i]) bits[i >> 3] |= 1 << (i & 7); return { w, h, bits: bits.buffer }; };
export const unpackMask = ({ w, h, bits }) => { const b = new Uint8Array(bits), m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = b[i >> 3] >> (i & 7) & 1; return m; };

export async function buildImages(photo, mask, w, h) {
  const cut = mask && cutout(photo, mask, w, h, 900), big = cut || shrink(photo, 1000), type = cut ? 'image/png' : 'image/jpeg';
  return { photo: await toBuf(photo, 'image/jpeg', 0.86), cut: await toBuf(big, type, 0.86), thumb: await toBuf(shrink(big, 340), type, 0.84), mask: cut ? packMask(mask, w, h) : null };
}

// Anzeige: Adressen werden wiederverwendet und bei vielen Bildern wieder freigegeben
const urls = new Map();
export async function url(id, kind) {
  const k = id + '/' + kind; let p = urls.get(k);
  if (p) { urls.delete(k); urls.set(k, p); return p; }
  p = image(id, kind).then(r => r ? URL.createObjectURL(new Blob([r.buf], { type: r.type })) : ''); urls.set(k, p);
  if (urls.size > 900) { const [old, q] = urls.entries().next().value; urls.delete(old); q.then(u => u && URL.revokeObjectURL(u)); }
  return p;
}
export function forget(id) { for (const k of ['photo', 'cut', 'thumb']) { const p = urls.get(id + '/' + k); urls.delete(id + '/' + k); p?.then(u => u && setTimeout(() => URL.revokeObjectURL(u), 2000)); } }

const seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); fill(e.target); } }, { rootMargin: '500px' });
const fill = el => url(el.dataset.id, el.dataset.kind).then(u => { if (u) el.src = u; });
export function picture(item, kind = 'thumb', alt = '') { const el = new Image(); el.alt = alt; el.decoding = 'async'; el.draggable = false; el.dataset.id = item.id; el.dataset.kind = kind; if (!item.cut) el.className = 'whole'; kind === 'thumb' ? seen.observe(el) : fill(el); return el; }
