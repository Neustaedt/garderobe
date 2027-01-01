// Startet die Bildanalyse in einem Hintergrund-Thread, damit die Oberfläche flüssig bleibt.
let worker, seq = 0; const open = new Map();
function start() {
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: { id, res, err } }) => { const p = open.get(id); open.delete(id); if (p) err ? p.no(new Error(err)) : p.ok(res); };
    worker.onerror = () => { worker = null; for (const p of open.values()) inline(p.job).then(p.ok, p.no); open.clear(); };
  } catch { worker = null; }
}
const inline = job => import('./analyse.js').then(m => m.analyse(job));
export function analyse(job) {
  if (worker === undefined) start();
  if (!worker) return inline(job);
  return new Promise((ok, no) => { const id = ++seq; open.set(id, { ok, no, job }); worker.postMessage({ id, job }); });
}
