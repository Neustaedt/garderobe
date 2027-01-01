// Haupt- und Nebenfarbe aus den Pixeln des Kleidungsstücks (K-Means im Lab-Farbraum).
import { rgbToLab, labToHex, deltaE } from '../color/space.js';
import { kmeans } from './kmeans.js';

const LW = 0.55; // Helligkeit zählt weniger: Falten und Schatten sind keine eigene Farbe

export function dominantColors(img, mask) {
  const { data, width: W, height: H } = img, idx = [];
  const inside = (i, x, y) => !mask || (mask[i] && x > 2 && y > 2 && x < W - 3 && y < H - 3 && mask[i - 3] && mask[i + 3] && mask[i - 3 * W] && mask[i + 3 * W]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (inside(i, x, y)) idx.push(i); }
  if (idx.length < 30) { if (!mask) return null; for (let i = 0; i < W * H; i++) if (mask[i]) idx.push(i); }
  if (!idx.length) return null;
  const step = Math.max(1, idx.length / 9000), pts = [], full = [];
  for (let t = 0; t < idx.length; t += step) { const p = idx[t | 0] * 4, l = rgbToLab(data[p], data[p + 1], data[p + 2]); full.push(l); pts.push([l[0] * LW, l[1], l[2]]); }
  const { centers, labels, count } = kmeans(pts, 7, 14);
  let g = centers.map((c, k) => ({ L: c[0] / LW, a: c[1], b: c[2], n: count[k], ks: [k] })).filter(x => x.n);
  // Ähnliche Gruppen zusammenfassen, bis nur echte Farbunterschiede bleiben
  for (; ;) {
    let best = null, bd = 1;
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const d = separation(g[i], g[j]); if (d < bd) { bd = d; best = [i, j]; } }
    if (!best) break;
    const [i, j] = best, p = g[i], q = g[j], n = p.n + q.n;
    g[i] = { L: (p.L * p.n + q.L * q.n) / n, a: (p.a * p.n + q.a * q.n) / n, b: (p.b * p.n + q.b * q.n) / n, n, ks: [...p.ks, ...q.ks] };
    g.splice(j, 1);
  }
  g.sort((x, y) => y.n - x.n);
  const pick = c => { // typischer, eher beleuchteter Ton der Gruppe statt Schatten-Mittelwert
    const m = []; for (let i = 0; i < full.length; i++) if (c.ks.includes(labels[i])) m.push(full[i]);
    m.sort((x, y) => x[0] - y[0]);
    const s = m.slice(m.length * 0.4 | 0, Math.max(1, Math.ceil(m.length * 0.85))), r = [0, 0, 0];
    for (const v of s) for (let k = 0; k < 3; k++) r[k] += v[k] / s.length;
    return r;
  };
  const main = pick(g[0]), res = { main: labToHex(main), share: g[0].n / pts.length, second: null };
  for (const c of g.slice(1)) { if (c.n / pts.length < 0.1) break; const l = pick(c); if (deltaE(main, l) > 17) { res.second = labToHex(l); break; } }
  return res;
}

function separation(p, q) { // < 1: dieselbe Farbe
  const Cp = Math.hypot(p.a, p.b), Cq = Math.hypot(q.a, q.b), dL = Math.abs(p.L - q.L), dab = Math.hypot(p.a - q.a, p.b - q.b);
  // Schatten senken Helligkeit und Sättigung gemeinsam, der Farbton bleibt
  const dh = Cp > 9 && Cq > 9 ? Math.abs(((Math.atan2(p.b, p.a) - Math.atan2(q.b, q.a)) * 180 / Math.PI + 540) % 360 - 180) : 0;
  const sameHue = Cp > 9 && Cq > 9 && dh < 16;
  return Math.hypot(dL / (sameHue ? 30 : 26), dab / (sameHue ? 26 : 13), dh / 40);
}
