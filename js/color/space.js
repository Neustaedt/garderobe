// Farbräume und Farbabstände. Keine Abhängigkeiten, läuft auch im Worker.
const lin = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; lin[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;

export function rgbToLab(r, g, b) {
  const R = lin[r], G = lin[g], B = lin[b];
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function labToHex([L, a, b]) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const inv = t => t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787;
  const X = inv(fx) * 0.95047, Y = inv(fy), Z = inv(fz) * 1.08883;
  return '#' + [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z]
    .map(c => { c = Math.max(0, Math.min(1, c)); c = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; return Math.round(c * 255).toString(16).padStart(2, '0'); }).join('');
}

export const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const hexToLab = h => rgbToLab(...hexToRgb(h));

// Wahrgenommener Farbabstand (CIEDE2000)
export function deltaE([L1, a1, b1], [L2, a2, b2]) {
  const rad = Math.PI / 180, C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm7 = ((C1 + C2) / 2) ** 7;
  const G = 0.5 * (1 - Math.sqrt(Cm7 / (Cm7 + 25 ** 7)));
  const A1 = a1 * (1 + G), A2 = a2 * (1 + G), c1 = Math.hypot(A1, b1), c2 = Math.hypot(A2, b2);
  const hue = (x, y) => x || y ? (Math.atan2(y, x) / rad + 360) % 360 : 0;
  const h1 = hue(A1, b1), h2 = hue(A2, b2);
  let dh = h2 - h1, hm = h1 + h2;
  if (c1 * c2 === 0) dh = 0;
  else if (Math.abs(dh) > 180) { dh += dh > 0 ? -360 : 360; hm = (hm + (hm < 360 ? 360 : -360)) / 2; } else hm /= 2;
  const dL = L2 - L1, dC = c2 - c1, dH = 2 * Math.sqrt(c1 * c2) * Math.sin(dh * rad / 2);
  const Lm = (L1 + L2) / 2, Cm = (c1 + c2) / 2;
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cm, SH = 1 + 0.015 * Cm * T;
  const RT = -Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad) * 2 * Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7));
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}

// Farbton auf dem klassischen Malerfarbkreis (Rot 0, Gelb 120, Blau 240).
// Darauf liegen die Komplementärpaare so, wie die Farblehre sie beschreibt: Blau/Orange, Rot/Grün, Gelb/Violett.
const WHEEL = [[0, 0], [30, 60], [60, 120], [120, 180], [180, 212], [240, 240], [285, 300], [330, 340], [360, 360]];
export function wheelHue(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => v / 255), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (!d) return 0;
  const h = 60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4);
  const i = WHEEL.findIndex(([x], k) => k && h <= x), [x0, y0] = WHEEL[i - 1], [x1, y1] = WHEEL[i];
  return y0 + (h - x0) / (x1 - x0) * (y1 - y0);
}
