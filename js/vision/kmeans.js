// K-Means mit festem Zufallsstart, damit dasselbe Foto immer dasselbe Ergebnis liefert.
export function rng(seed = 7) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function kmeans(pts, k, iter = 12) { // pts: [[x,y,z], ...]
  const R = rng(), n = pts.length, c = [pts[R() * n | 0].slice()], d2 = new Float64Array(n).fill(1e12), lab = new Uint8Array(n);
  const D = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
  while (c.length < k) {
    let s = 0; for (let i = 0; i < n; i++) { d2[i] = Math.min(d2[i], D(pts[i], c[c.length - 1])); s += d2[i]; }
    if (s < 1e-6) break;
    let r = R() * s, i = 0; while (i < n - 1 && (r -= d2[i]) > 0) i++;
    c.push(pts[i].slice());
  }
  let count;
  for (let t = 0; t < iter; t++) {
    const sum = c.map(() => [0, 0, 0]); count = c.map(() => 0);
    for (let i = 0; i < n; i++) {
      let b = 0, bd = Infinity;
      for (let j = 0; j < c.length; j++) { const d = D(pts[i], c[j]); if (d < bd) { bd = d; b = j; } }
      lab[i] = b; count[b]++; for (let a = 0; a < 3; a++) sum[b][a] += pts[i][a];
    }
    c.forEach((m, j) => { if (count[j]) for (let a = 0; a < 3; a++) m[a] = sum[j][a] / count[j]; });
  }
  return { centers: c, labels: lab, count };
}
