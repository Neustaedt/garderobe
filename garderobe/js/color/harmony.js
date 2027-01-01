// Bewertet Farbpaare und ganze Outfits von 0 bis 100: Erfahrungswerte aus pairs.js, gemischt mit Farbkreis-Regeln.
import { hexToLab, deltaE, wheelHue } from './space.js';
import { COLOR } from './palette.js';
import { pairLevel } from './pairs.js';

const info = new Map(), cache = new Map();
function look(c) {
  let i = info.get(c.hex + c.id);
  if (!i) { const lab = hexToLab(c.hex), C = Math.hypot(lab[1], lab[2]), p = COLOR[c.id]; info.set(c.hex + c.id, i = { lab, L: lab[0], C, hue: wheelHue(c.hex), temp: p.temp, neutral: p.neutral, name: p.name }); }
  return i;
}
const gap = (x, y) => Math.abs((x - y + 540) % 360 - 180);

export function theory(p, q) { // Farblehre ohne Datenbank
  const dE = deltaE(p.lab, q.lab), dL = Math.abs(p.L - q.L), dh = gap(p.hue, q.hue), vivid = p.C > 48 && q.C > 48;
  if (p.neutral && q.neutral) return dE < 5 ? [74, 'mono'] : dE < 12 ? [58, 'knapp'] : [72 + Math.min(14, dL * 0.3) - (p.temp * q.temp < 0 && dL < 15 ? 12 : 0), 'neutral'];
  if (p.neutral || q.neutral) return [76 + Math.min(10, dL * 0.25) - (dL < 12 ? 10 : 0), 'traeger'];
  if (dh < 18) return dE < 5 ? [72, 'mono'] : dL < 9 ? [56, 'knapp'] : [82, 'mono'];
  let r = dh < 55 ? [75, 'analog'] : dh < 95 ? [52, 'fremd'] : dh < 145 ? [56, 'triade'] : [vivid ? 62 : 75, 'komplementaer'];
  if (vivid && dh < 145) r[0] -= 12;
  if (p.temp * q.temp < 0 && r[1] !== 'komplementaer') r[0] -= 6;
  if (dL < 10) r[0] -= 5;
  return r;
}

export function pairScore(a, b) { // a, b: {hex, id}
  const k = a.hex + a.id + b.hex + b.id; let r = cache.get(k); if (r) return r;
  const p = look(a), q = look(b), [t, kind] = theory(p, q), lvl = a.id === b.id ? null : pairLevel(a.id, b.id);
  r = lvl === 'klassiker' ? { score: 0.75 * 97 + 0.25 * t, kind: 'klassiker' } : lvl === 'gut' ? { score: 0.65 * 88 + 0.35 * t, kind } : lvl === 'meiden' ? { score: 0.75 * 26 + 0.25 * t, kind: 'meiden' } : { score: t, kind };
  cache.set(k, r); if (cache.size > 60000) cache.clear();
  return r;
}

export function itemPair(x, y) { // zwei Kleidungsstücke, Nebenfarben eingeschlossen
  let s = pairScore(x.main, y.main).score;
  if (x.second) s += Math.max(-8, Math.min(5, (pairScore(x.second, y.main).score - 70) * 0.25));
  if (y.second) s += Math.max(-8, Math.min(5, (pairScore(y.second, x.main).score - 70) * 0.25));
  if ((x.second && x.second.id === y.main.id) || (y.second && y.second.id === x.main.id)) s += 5; // Farbe wird aufgegriffen
  return Math.max(0, Math.min(100, s));
}

const isPattern = i => i.pattern && i.pattern !== 'Einfarbig';
export function outfitPenalty(items) {
  let s = 0; const hues = [];
  const pat = items.filter(isPattern); if (pat.length > 1) s += 13 * (pat.length - 1);
  for (const i of items) { const c = look(i.main); if (!c.neutral && c.C > 20 && !hues.some(h => gap(h, c.hue) < 28)) hues.push(c.hue); }
  if (hues.length > 2) s += 11 * (hues.length - 2);
  if (items.filter(i => look(i.main).C > 55).length > 2) s += 8;
  return s;
}

const SAY = {
  klassiker: (a, b) => `${a} und ${b} sind ein zeitloser Klassiker.`, neutral: (a, b) => `${a} und ${b} sind beide neutral und wirken ruhig zusammen.`,
  traeger: (a, b, n, c) => `${n} ist neutral und lässt ${c} wirken.`, mono: a => `Ton in Ton mit ${a}.`, analog: (a, b) => `${a} und ${b} liegen im Farbkreis nebeneinander.`,
  komplementaer: (a, b) => `${a} und ${b} stehen sich im Farbkreis gegenüber und beleben sich.`, triade: (a, b) => `${a} und ${b} setzen einen deutlichen Kontrast.`,
  fremd: (a, b) => `${a} und ${b} sind eine ungewöhnliche Mischung.`, knapp: (a, b) => a === b ? `Zwei ähnliche Töne in ${a}, fast gleich.` : `${a} und ${b} liegen sehr nah beieinander.`, meiden: (a, b) => `${a} und ${b} beißen sich leicht.`,
};
export function explain(x, y) {
  const r = pairScore(x.main, y.main), a = COLOR[x.main.id], b = COLOR[y.main.id], n = a.neutral ? a : b, c = a.neutral ? b : a;
  return SAY[r.kind](a.name, b.name, n.name, c.name);
}
export const verdict = s => s >= 84 ? 'Sehr harmonisch' : s >= 72 ? 'Harmonisch' : s >= 60 ? 'Stimmig mit Kontrast' : 'Gewagt';
