// Minimaler Schnitt auf einem Pixelgitter mit 8er-Nachbarschaft (Boykov-Kolmogorov).
// tr[i] > 0: Zug zum Vordergrund, tr[i] < 0: Zug zum Hintergrund. cap[i*8+d]: Kantengewicht.
export const DX = [1, -1, 0, 0, 1, -1, 1, -1], DY = [0, 0, 1, -1, 1, -1, -1, 1];
const NONE = -1, TERM = 8, ORPHAN = 9;

export function minCut(w, h, tr, cap) {
  const n = w * h, off = DX.map((x, d) => x + DY[d] * w);
  const parent = new Int8Array(n).fill(NONE), sink = new Uint8Array(n), ts = new Int32Array(n), dist = new Int32Array(n);
  const inQ = new Uint8Array(n), Q = new Int32Array(n + 1);
  let qh = 0, qt = 0, time = 0;
  const activate = i => { if (!inQ[i]) { inQ[i] = 1; Q[qt] = i; qt = qt === n ? 0 : qt + 1; } };
  let orphans = [];
  for (let i = 0; i < n; i++) if (tr[i]) { parent[i] = TERM; sink[i] = tr[i] < 0 ? 1 : 0; dist[i] = 1; activate(i); }

  const augment = (s, d) => {
    const t = s + off[d];
    let m = cap[s * 8 + d];
    for (let i = s; ;) { const p = parent[i]; if (p === TERM) { m = Math.min(m, tr[i]); break; } const j = i + off[p]; m = Math.min(m, cap[j * 8 + (p ^ 1)]); i = j; }
    for (let i = t; ;) { const p = parent[i]; if (p === TERM) { m = Math.min(m, -tr[i]); break; } m = Math.min(m, cap[i * 8 + p]); i += off[p]; }
    cap[s * 8 + d] -= m; cap[t * 8 + (d ^ 1)] += m;
    for (let i = s; ;) {
      const p = parent[i];
      if (p === TERM) { tr[i] -= m; if (!tr[i]) { parent[i] = ORPHAN; orphans.push(i); } break; }
      const j = i + off[p]; cap[i * 8 + p] += m; cap[j * 8 + (p ^ 1)] -= m;
      if (!cap[j * 8 + (p ^ 1)]) { parent[i] = ORPHAN; orphans.push(i); } i = j;
    }
    for (let i = t; ;) {
      const p = parent[i];
      if (p === TERM) { tr[i] += m; if (!tr[i]) { parent[i] = ORPHAN; orphans.push(i); } break; }
      const j = i + off[p]; cap[j * 8 + (p ^ 1)] += m; cap[i * 8 + p] -= m;
      if (!cap[i * 8 + p]) { parent[i] = ORPHAN; orphans.push(i); } i = j;
    }
  };

  const adopt = i => {
    const T = sink[i]; let best = NONE, bd = 1e9;
    for (let d = 0; d < 8; d++) {
      const j = i + off[d];
      if (!((T ? cap[i * 8 + d] : cap[j * 8 + (d ^ 1)]) > 0) || parent[j] === NONE || sink[j] !== T) continue;
      let k = j, l = 0;
      for (; ;) {
        if (ts[k] === time) { l += dist[k]; break; }
        const p = parent[k]; l++;
        if (p === TERM) { ts[k] = time; dist[k] = 1; break; }
        if (p === ORPHAN) { l = 1e9; break; }
        k += off[p];
      }
      if (l < 1e9) {
        if (l < bd) { bd = l; best = d; }
        for (k = j; ts[k] !== time; k += off[parent[k]]) { ts[k] = time; dist[k] = l--; }
      }
    }
    if (best !== NONE) { parent[i] = best; ts[i] = time; dist[i] = bd + 1; return; }
    parent[i] = NONE; ts[i] = 0;
    for (let d = 0; d < 8; d++) {
      const j = i + off[d];
      if (j < 0 || j >= n || parent[j] === NONE || sink[j] !== T) continue;
      if ((T ? cap[i * 8 + d] : cap[j * 8 + (d ^ 1)]) > 0) activate(j);
      const p = parent[j];
      if (p < TERM && j + off[p] === i) { parent[j] = ORPHAN; orphans.push(j); }
    }
  };

  while (qh !== qt) {
    const i = Q[qh];
    if (parent[i] === NONE) { inQ[i] = 0; qh = qh === n ? 0 : qh + 1; continue; }
    const T = sink[i]; let found = false;
    for (let d = 0; d < 8; d++) {
      const j = i + off[d];
      if (!((T ? cap[j * 8 + (d ^ 1)] : cap[i * 8 + d]) > 0)) continue;
      if (parent[j] === NONE) { parent[j] = d ^ 1; sink[j] = T; ts[j] = ts[i]; dist[j] = dist[i] + 1; activate(j); }
      else if (sink[j] !== T) { time++; T ? augment(j, d ^ 1) : augment(i, d); found = true; break; }
      else if (ts[j] <= ts[i] && dist[j] > dist[i]) { parent[j] = d ^ 1; ts[j] = ts[i]; dist[j] = dist[i] + 1; }
    }
    if (found) { while (orphans.length) { const o = orphans; orphans = []; for (const x of o) adopt(x); } }
    else { inQ[i] = 0; qh = qh === n ? 0 : qh + 1; }
  }
  const fg = new Uint8Array(n);
  for (let i = 0; i < n; i++) fg[i] = parent[i] !== NONE && !sink[i] ? 1 : 0;
  return fg;
}
