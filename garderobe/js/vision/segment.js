// Freistellung ohne KI: Hintergrundfarben vom Bildrand lernen, danach GrabCut
// (Farbmischmodelle + minimaler Schnitt). Zuerst grob, dann nur entlang der Kante fein.
import { rgbToLab } from '../color/space.js';
import { kmeans } from './kmeans.js';
import { minCut, DX, DY } from './maxflow.js';

const COARSE = 190, GAMMA = 45, K = 5, BIG = 1e7, CONTRAST = 0.72;

function toLab(img, w, h) { // flächig gemittelt verkleinern
  const { data, width: W, height: H } = img, out = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = x * W / w | 0, x1 = Math.max(x0 + 1, (x + 1) * W / w | 0), y0 = y * H / h | 0, y1 = Math.max(y0 + 1, (y + 1) * H / h | 0);
    let r = 0, g = 0, b = 0, c = 0;
    for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) { const p = (v * W + u) * 4; r += data[p]; g += data[p + 1]; b += data[p + 2]; c++; }
    out.set(rgbToLab(r / c | 0, g / c | 0, b / c | 0), (y * w + x) * 3);
  }
  return out;
}

function fitGMM(lab, sel) { // sel: Pixelindizes
  if (sel.length < 20) return null;
  const step = Math.max(1, sel.length / 5000 | 0), pts = [];
  for (let i = 0; i < sel.length; i += step) { const p = sel[i] * 3; pts.push([lab[p], lab[p + 1], lab[p + 2]]); }
  const { centers, labels, count } = kmeans(pts, K, 8);
  return centers.map((m, k) => {
    if (count[k] < 4) return null;
    const S = [6, 0, 0, 6, 0, 6]; // Mindeststreuung gegen Überanpassung
    for (let i = 0; i < pts.length; i++) if (labels[i] === k) {
      const a = pts[i][0] - m[0], b = pts[i][1] - m[1], c = pts[i][2] - m[2], q = 1 / count[k];
      S[0] += a * a * q; S[1] += a * b * q; S[2] += a * c * q; S[3] += b * b * q; S[4] += b * c * q; S[5] += c * c * q;
    }
    const [a, b, c, d, e, f] = S, det = a * (d * f - e * e) - b * (b * f - c * e) + c * (b * e - c * d);
    return { m, w: count[k] / pts.length / Math.sqrt(det), I: [(d * f - e * e) / det, (c * e - b * f) / det, (b * e - c * d) / det, (a * f - c * c) / det, (b * c - a * e) / det, (a * d - b * b) / det] };
  }).filter(Boolean);
}
function nll(g, L, a, b) {
  let p = 1e-12;
  for (const { m, w, I } of g) {
    const x = L - m[0], y = a - m[1], z = b - m[2];
    p += w * Math.exp(-0.5 * (x * x * I[0] + 2 * x * y * I[1] + 2 * x * z * I[2] + y * y * I[3] + 2 * y * z * I[4] + z * z * I[5]));
  }
  return -Math.log(p);
}

const d2 = (lab, i, j) => (lab[i * 3] - lab[j * 3]) ** 2 + (lab[i * 3 + 1] - lab[j * 3 + 1]) ** 2 + (lab[i * 3 + 2] - lab[j * 3 + 2]) ** 2;
function edges(lab, w, h) {
  let s = 0, c = 0;
  for (let i = 0; i < w * h - w - 1; i += 3) { s += d2(lab, i, i + 1) + d2(lab, i, i + w); c += 2; }
  const beta = 1 / (2 * s / c + 1e-3), cap = new Int32Array(w * h * 8);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let d = 0; d < 8; d += 2) {
    const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    const i = y * w + x, j = Y * w + X;
    cap[i * 8 + d] = cap[j * 8 + d + 1] = 20 * GAMMA * (0.06 + Math.exp(-beta * d2(lab, i, j))) / (d > 3 ? 1.414 : 1);
  }
  return cap;
}

// Erste Schätzung: Was ähnelt den Farben am Bildrand?
function firstGuess(lab, w, h) {
  const n = w * h, bw = Math.max(2, Math.round(Math.min(w, h) * 0.035)), border = [], centre = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (x < bw || y < bw || x >= w - bw || y >= h - bw) border.push(i);
    else if (Math.abs(x / w - 0.5) < 0.17 && Math.abs(y / h - 0.5) < 0.2) centre.push(i);
  }
  const P = i => [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]];
  const { centers, count } = kmeans(border.map(P), 6, 10);
  const near = p => { let b = 0, bd = 1e9; centers.forEach((c, k) => { const d = 0.5 * (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; b = k; } }); return [b, bd]; };
  const mid = centers.map(() => 0); for (const i of centre) { const [k, d] = near(P(i)); if (d < 150) mid[k]++; }
  // Ragt das Kleidungsstück über den Rand, gehört seine Farbe nicht zum Hintergrund.
  const isItem = centers.map((_, k) => mid[k] / centre.length > 0.35 && count[k] / border.length < 0.3);
  const score = new Float32Array(n);
  for (let i = 0; i < n; i++) { const [k, d] = near(P(i)); score[i] = isItem[k] ? 400 : d; }
  const sorted = Float32Array.from(border, i => score[i]).sort(), thr = Math.min(500, Math.max(40, sorted[sorted.length * 0.9 | 0] * 1.5));
  const fg = new Uint8Array(n); let c = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, r = Math.hypot(x / w - 0.5, y / h - 0.5); if (score[i] > thr * (0.6 + 2 * r * r * 2)) { fg[i] = 1; c++; } }
  if (c < n * 0.06) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.abs(x / w - 0.5) < 0.28 && Math.abs(y / h - 0.5) < 0.32) fg[y * w + x] = 1;
  return { fg, border, isItem, near, P };
}

// Kleine Inseln entfernen, kleine Löcher schließen. Schuhpaare bleiben erhalten.
function clean(m, w, h, hard) {
  const n = w * h, id = new Int32Array(n).fill(-1), comps = [], st = [];
  for (let s = 0; s < n; s++) if (id[s] < 0) {
    const k = comps.length, v = m[s]; let size = 0, edge = false, keep = false; st.push(s); id[s] = k;
    while (st.length) {
      const i = st.pop(), x = i % w; size++; if (!x || x === w - 1 || i < w || i >= n - w) edge = true;
      if (hard && hard[i]) keep = true;
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && id[j] < 0 && m[j] === v) { id[j] = k; st.push(j); }
    }
    comps.push({ v, size, edge, keep });
  }
  const big = Math.max(0, ...comps.filter(c => c.v).map(c => c.size));
  for (let i = 0; i < n; i++) { const c = comps[id[i]]; if (c.keep) continue; if (c.v && c.size < big * 0.18) m[i] = 0; else if (!c.v && !c.edge && c.size < big * 0.03) m[i] = 1; }
}

const scaleHard = (hint, W, H, w, h) => { const o = new Uint8Array(w * h); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = hint[y * W + x]; if (v) o[(y * h / H | 0) * w + (x * w / W | 0)] = v; } return o; };

/**
 * @param img  {data, width, height} RGBA
 * @param hint optional Uint8Array je Pixel: 1 sicher Kleidung, 2 sicher Hintergrund
 * @param start optional Uint8Array je Pixel: bisherige Auswahl als Ausgangspunkt
 * @param keep  true: bisherige Auswahl weitgehend beibehalten
 * @returns {mask, contrast, leak, unsure}  mask: Uint8Array 0/1 in Bildgröße
 */
export function segment(img, hint, start, keep = false) {
  const { width: W, height: H } = img, s = Math.min(1, COARSE / Math.max(W, H)), w = Math.round(W * s), h = Math.round(H * s), n = w * h;
  const lab = toLab(img, w, h), hard = hint && scaleHard(hint, W, H, w, h);
  let fg; const soft = new Int32Array(n);
  if (start) { fg = new Uint8Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) fg[y * w + x] = start[Math.min(H - 1, (y + 0.5) / s | 0) * W + Math.min(W - 1, (x + 0.5) / s | 0)];
    const pull = keep ? 30 : 12; for (let i = 0; i < n; i++) soft[i] = fg[i] ? pull : -pull; } // Vorgabe des Benutzers hat Gewicht
  else {
    const g = firstGuess(lab, w, h); fg = g.fg;
    for (const i of g.border) if (!g.isItem[g.near(g.P(i))[0]]) soft[i] = -260; // Rand ist meist Hintergrund
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = Math.hypot((x / w - 0.5) * 2, (y / h - 0.5) * 2); soft[y * w + x] += 22 * (0.75 - r); }
  }
  if (hard) for (let i = 0; i < n; i++) if (hard[i]) fg[i] = hard[i] === 1 ? 1 : 0;
  const base = edges(lab, w, h); let G, B;
  for (let it = 0; it < 4; it++) {
    const a = [], b = []; for (let i = 0; i < n; i++) (fg[i] ? a : b).push(i);
    const g1 = fitGMM(lab, a), g2 = fitGMM(lab, b); if (!g1 || !g2) break; G = g1; B = g2;
    const tr = new Int32Array(n);
    for (let i = 0; i < n; i++) tr[i] = hard && hard[i] ? (hard[i] === 1 ? BIG : -BIG)
      : 20 * (Math.max(-28, Math.min(28, nll(B, lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]) - nll(G, lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2])))) + 20 * soft[i] / 4;
    const next = minCut(w, h, tr, base.slice());
    let c = 0, diff = 0; for (let i = 0; i < n; i++) { c += next[i]; diff += next[i] !== fg[i]; }
    if (c < n * 0.01) break; // kollabiert: letzte brauchbare Auswahl behalten
    fg = next; if (diff < n * 0.002) break;
  }
  clean(fg, w, h, hard);
  // Wie deutlich ist die gefundene Kante? Verläuft sie quer durch gleichfarbige Flächen, ist das Ergebnis unsicher.
  let weak = 0, rim = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (fg[i]) for (const o of [1, -1, w, -w]) if (!fg[i + o]) { rim++; if (Math.max(d2(lab, i, i + o), d2(lab, i, i + 2 * o) || 0, d2(lab, i - o, i + o)) < 90) weak++; } }
  const contrast = 1 - weak / (rim || 1);
  // Wie viel Kleidungsfarbe liegt noch dicht außerhalb?
  let leak = 0, ring = 0;
  if (G) for (let y = 4; y < h - 4; y += 2) for (let x = 4; x < w - 4; x += 2) { const i = y * w + x; if (fg[i] || ![1, -1, w, -w].some(o => fg[i + o * 3] || (fg[i + o * 8] && x > 8 && x < w - 9))) continue; ring++; if (nll(G, lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]) < nll(B, lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2])) leak++; }
  leak /= ring || 1;

  // Feinschnitt nur im Streifen um die grobe Kante
  const N = W * H, mask = new Uint8Array(N), band = new Uint8Array(N), q = Math.ceil(1.6 / s);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mask[y * W + x] = fg[Math.min(h - 1, y * s | 0) * w + Math.min(w - 1, x * s | 0)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if ((x + 1 < W && mask[i] !== mask[i + 1]) || (y + 1 < H && mask[i] !== mask[i + W]))
    for (let v = Math.max(0, y - q); v <= Math.min(H - 1, y + q); v++) band.fill(1, v * W + Math.max(0, x - q), v * W + Math.min(W - 1, x + q) + 1); }
  if (G && s < 1) {
    const L = toLab(img, W, H), cap = edges(L, W, H), tr = new Int32Array(N), off = DX.map((x, d) => x + DY[d] * W);
    for (let i = 0; i < N; i++) if (band[i]) {
      if (hint && hint[i]) tr[i] = hint[i] === 1 ? BIG : -BIG;
      else tr[i] = 20 * Math.max(-12, Math.min(12, nll(B, L[i * 3], L[i * 3 + 1], L[i * 3 + 2]) - nll(G, L[i * 3], L[i * 3 + 1], L[i * 3 + 2])));
      for (let d = 0; d < 8; d++) { const c = cap[i * 8 + d]; if (c && !band[i + off[d]]) tr[i] += mask[i + off[d]] ? c : -c; }
    }
    for (let i = 0; i < N; i++) for (let d = 0; d < 8; d++) { const k = i * 8 + d; if (cap[k] && !(band[i] && band[i + off[d]])) cap[k] = 0; }
    const cut = minCut(W, H, tr, cap);
    for (let i = 0; i < N; i++) if (band[i]) mask[i] = cut[i];
    clean(mask, W, H, hint);
  }
  let area = 0, edge = 0;
  for (let i = 0; i < N; i++) area += mask[i];
  for (let x = 0; x < W; x++) edge += mask[x] + mask[N - 1 - x];
  for (let y = 0; y < H; y++) edge += mask[y * W] + mask[y * W + W - 1];
  return { mask, contrast, leak, unsure: contrast < CONTRAST || leak > 0.3 || area < N * 0.11 || area > N * 0.82 || edge > (W + H) * 2 * 0.22 };
}
