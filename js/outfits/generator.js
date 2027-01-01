// Outfit-Generator: reine Logik ohne Oberfläche und ohne Datenbankzugriff.
import { TYPES, roleOf, currentSeason } from '../config.js';
import { itemPair, outfitPenalty, explain, verdict } from '../color/harmony.js';

const DAY = 864e5, WEIGHT = { 'top|bottom': 4, 'bottom|shoes': 2.5, 'top|shoes': 2, 'onepiece|shoes': 4, 'layer|top': 3, 'layer|bottom': 2, 'layer|onepiece': 4, 'layer|shoes': 1, 'accessory|*': 1 };
const weight = (a, b) => WEIGHT[a + '|' + b] || WEIGHT[b + '|' + a] || 1;
export const ORDER = ['layer', 'top', 'onepiece', 'bottom', 'shoes', 'accessory'];
export const baseKey = items => items.filter(i => !['layer', 'accessory'].includes(roleOf(i))).map(i => i.id).sort().join('+');

/** Reine Stil- und Farbwertung eines beliebigen Outfits (0 bis 100). Auch für selbst erstellte Outfits nutzbar. */
export function rate(items) {
  let sum = 0, w = 0, min = 100;
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const s = itemPair(items[i], items[j]), g = weight(roleOf(items[i]), roleOf(items[j])); sum += s * g; w += g; if (s < min) min = s;
  }
  const f = items.map(i => TYPES[i.type].form), spread = Math.max(...f) - Math.min(...f);
  return Math.max(0, 0.72 * sum / (w || 1) + 0.28 * min - outfitPenalty(items) - Math.max(0, spread - 1.1) * 9);
}

export function fits(item, { season, occasion }) {
  const s = item.seasons?.length ? item.seasons : TYPES[item.type].seasons;
  if (season && s && !s.includes(season)) return false;
  return !occasion || !item.occasions?.length || item.occasions.includes(occasion);
}

/**
 * opts: season ('auto' | 'alle' | Saison), occasion, layer, accessory (bool), pinned [id], exclude [id], count
 * @returns {outfits: [{items, score, verdict, reasons, key}], missing: [Rollen]}
 */
export function generate(all, wears = [], shown = [], opts = {}, now = Date.now(), rnd = Math.random) {
  const season = opts.season === 'alle' ? null : !opts.season || opts.season === 'auto' ? currentSeason(new Date(now)) : opts.season;
  const pinned = new Set(opts.pinned), excl = new Set(opts.exclude), pool = { top: [], bottom: [], onepiece: [], shoes: [], layer: [], accessory: [] };
  for (const i of all) if (pool[roleOf(i)] && !excl.has(i.id) && (pinned.has(i.id) || fits(i, { season, occasion: opts.occasion }))) pool[roleOf(i)].push(i);
  const pins = all.filter(i => pinned.has(i.id)), pinRole = new Set(pins.map(roleOf));
  for (const r of pinRole) pool[r] = pool[r].filter(i => pinned.has(i.id));
  if (pinRole.has('onepiece')) pool.top = pool.bottom = [];
  else if (pinRole.has('top') || pinRole.has('bottom')) pool.onepiece = [];

  const missing = [];
  if (!pool.shoes.length) missing.push('shoes');
  if (!pool.onepiece.length) { if (!pool.top.length) missing.push('top'); if (!pool.bottom.length) missing.push('bottom'); }
  if (!pool.shoes.length || (!pool.onepiece.length && missing.length)) return { outfits: [], missing, season };

  // Frische: getragene Kombinationen und gerade erst getragene Teile treten zurück
  const combo = new Map(), last = new Map();
  for (const w of wears) { const d = (now - w.at) / DAY; combo.set(w.key, Math.min(combo.get(w.key) ?? 1e9, d)); for (const id of w.items) last.set(id, Math.min(last.get(id) ?? 1e9, d)); }
  const recent = new Map(shown.map((k, i) => [k, i]));
  const wear = new Map(all.map(i => { const d = last.get(i.id); return [i.id, d === undefined || d > 6 || pinned.has(i.id) ? 0 : (['top', 'onepiece'].includes(roleOf(i)) ? 12 : 3) * (1 - d / 7)]; }));
  const tired = base => {
    const k = baseKey(base), d = combo.get(k), s = recent.get(k);
    return (d === undefined ? 0 : 8 + 34 * Math.max(0, 1 - d / 30)) + (s === undefined ? 0 : 10 + 14 * s / shown.length) + base.reduce((a, i) => a + wear.get(i.id), 0);
  };

  // Sehr große Schränke: zufällige Auswahl je Durchlauf, damit die Antwort sofort kommt
  const some = (a, n) => a.length <= n ? a : a.map(x => [rnd(), x]).sort((x, y) => x[0] - y[0]).slice(0, n).map(x => x[1]);
  const T = some(pool.top, 60), B = some(pool.bottom, 36), S = some(pool.shoes, 22), cand = [];
  const add = base => { const score = rate(base); cand.push({ base, score, rank: score - tired(base) + rnd() * 9 }); };
  for (const s of S) { for (const o of pool.onepiece) add([o, s]); for (const b of B) { if (itemPair(b, s) < 38 && !(pinned.has(b.id) && pinned.has(s.id))) continue; for (const t of T) add([t, b, s]); } }
  cand.sort((a, b) => b.rank - a.rank);

  // Abwechslung: jedes weitere Outfit soll sich von den schon gewählten unterscheiden
  const out = [], use = new Map(), top = cand.slice(0, 1500), count = opts.count || 6;
  const good = top.filter(c => c.score >= 60), list = good.length ? good : top;
  while (out.length < count && list.length) {
    let bi = -1, bv = -1e9;
    for (let i = 0; i < list.length; i++) { const v = list[i].rank - list[i].base.reduce((a, x) => a + (pinned.has(x.id) ? 0 : (use.get(x.id) || 0) * (roleOf(x) === 'shoes' ? 4 : 9)), 0); if (v > bv) { bv = v; bi = i; } }
    const [c] = list.splice(bi, 1); let items = c.base;
    for (const r of ['layer', 'accessory']) if ((opts[r] || pinRole.has(r)) && pool[r].length) {
      const best = some(pool[r], 30).map(x => { const s = rate([...items, x]); return [s - wear.get(x.id) - (use.get(x.id) || 0) * 6 + rnd() * 5, x, s]; }).sort((a, b) => b[0] - a[0])[0];
      if (best[2] >= 55 || pinRole.has(r)) items = [...items, best[1]];
    }
    for (const i of items) use.set(i.id, (use.get(i.id) || 0) + 1);
    out.push(describe(items));
  }
  return { outfits: out, missing: [], season };
}

export function describe(items) {
  items = [...items].sort((a, b) => ORDER.indexOf(roleOf(a)) - ORDER.indexOf(roleOf(b)));
  const score = rate(items), by = r => items.find(i => roleOf(i) === r), m = by('top') || by('onepiece'), reasons = [];
  for (const [a, b] of [[m, by('bottom')], [by('bottom') || m, by('shoes')], [by('layer'), m]]) if (a && b) { const t = explain(a, b); if (!reasons.includes(t)) reasons.push(t); }
  return { items, score, verdict: verdict(score), reasons, key: baseKey(items) };
}
