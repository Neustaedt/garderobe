import { h, put, icon, chip, dot, toast } from '../ui.js';
import { state, savePrefs, markShown, wear, unwear, label } from '../store.js';
import { picture } from '../images.js';
import { generate } from '../outfits/generator.js';
import { OCCASIONS, SEASONS, ROLES, roleOf, currentSeason } from '../config.js';
import { go } from '../app.js';

const memo = {}; // je Profil: aktuelle Vorschläge, damit sie beim Zurückkehren noch da sind
export function pinItem(id) { memo[state.profile.id] = { pins: new Set([id]), list: [], at: 0 }; }

export default function () {
  const m = memo[state.profile.id] ||= { pins: new Set(), list: [], at: 0 }, el = h('div.outfits');
  const live = new Map(state.items.map(i => [i.id, i]));
  for (const p of m.pins) if (!live.has(p)) m.pins.delete(p);
  // Nach Änderungen am Schrank sind gespeicherte Vorschläge überholt
  if (m.list.some(o => o.items.some(i => live.get(i.id) !== i))) m.list = [];
  const P = state.prefs, opts = () => ({ season: P.season, occasion: state.profile.occasions ? P.occasion : '', layer: P.layer, accessory: P.accessory, pinned: [...m.pins] });

  function fresh() { const r = generate(state.items, state.wears, state.shown, opts()); m.list = r.outfits; m.missing = r.missing; m.at = 0; m.open = null; note(); draw(); }
  const note = () => { const o = m.list[m.at]; if (o) markShown([o.key]); };
  const show = i => { m.at = i; m.open = null; note(); draw(); };
  const next = () => m.at + 1 < m.list.length ? show(m.at + 1) : fresh();
  // Nach Behalten oder Lösen: aktuelles Outfit bleibt stehen, die übrigen Vorschläge richten sich danach
  function follow() { const cur = m.list[m.at]; m.list = [cur, ...generate(state.items, state.wears, state.shown, opts()).outfits.filter(o => o.key !== cur.key).slice(0, 5)]; m.at = 0; m.open = null; draw(); }
  function swap(item) { // nur dieses Teil tauschen, den Rest behalten
    const cur = m.list[m.at], role = roleOf(item), rest = cur.items.filter(i => i !== item);
    m.tried = m.tried?.role === role && m.tried.rest === rest.map(i => i.id).join() ? m.tried : { role, rest: rest.map(i => i.id).join(), ids: [] };
    m.tried.ids.push(item.id);
    const run = ex => generate(state.items, [], [], { ...opts(), layer: role === 'layer' || rest.some(i => roleOf(i) === 'layer'), accessory: role === 'accessory' || rest.some(i => roleOf(i) === 'accessory'), pinned: rest.map(i => i.id), exclude: ex, count: 1 }).outfits[0];
    const ok = o => o && o.items.length === cur.items.length; let o = run(m.tried.ids);
    if (!ok(o)) { m.tried.ids = [item.id]; o = run([item.id]); }
    if (!ok(o)) return toast(`Dafür ist kein anderes Teil im Schrank.`);
    m.pins.delete(item.id); m.list[m.at] = o; note(); follow(); m.open = role; draw();
  }

  function draw() {
    const o = m.list[m.at];
    if (!o) return put(el, empty(m.missing || []));
    const roles = new Set(o.items.map(roleOf)), lay = (roles.has('onepiece') ? 'one' : 'two') + (roles.has('layer') ? ' layer' : '');
    const stage = h('section.stage', { 'data-lay': lay, 'aria-label': 'Vorgeschlagenes Outfit', onclick: () => { if (m.open) { m.open = null; draw(); } } }, o.items.map(i => {
      const r = roleOf(i), pin = m.pins.has(i.id), open = m.open === r;
      return h('div.piece' + (open ? '.open' : ''), { 'data-role': r, onclick: e => e.stopPropagation() },
        h('button.pic', { 'aria-label': label(i) + ', Optionen', 'aria-expanded': String(open), onclick: () => { m.open = open ? null : r; draw(); } }, picture(i, 'cut')),
        pin && h('span.pinned', { title: 'Wird behalten' }, icon('pin')),
        open && h('div.pop', null,
          h('button', { onclick: () => swap(i) }, icon('swap'), 'Tauschen'),
          h('button', { 'aria-pressed': String(pin), onclick: () => { pin ? m.pins.delete(i.id) : m.pins.add(i.id); follow(); } }, icon('pin'), pin ? 'Lösen' : 'Behalten'),
          h('button', { onclick: () => go('teil/' + i.id) }, icon('eye'), 'Ansehen')));
    }));
    let x0 = null; stage.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
    stage.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (x0 !== null && Math.abs(d) > 70) { e.preventDefault(); d < 0 ? next() : m.at && show(m.at - 1); } x0 = null; });
    const today = state.wears.find(w => w.key === o.key && new Date(w.at).toDateString() === new Date().toDateString());
    const set = (k, v) => { P[k] = v; savePrefs(); fresh(); };
    put(el, stage, h('section.panel', null,
      h('h1', null, o.verdict),
      h('ul.cloth', null, o.items.map(i => h('li', { style: { '--c': i.main.hex, '--d': i.second?.hex || i.main.hex } }, h('span', null, label(i))))),
      h('div.why', null, o.reasons.map(r => h('p', null, r))),
      h('div.row.acts', null,
        today ? h('button.btn.done', { onclick: async () => { await unwear(today.id); draw(); } }, icon('check'), 'Heute getragen')
          : h('button.btn.main', { onclick: async () => { const w = await wear(o); draw(); toast('Als heute getragen gemerkt.', 'Rückgängig', async () => { await unwear(w.id); draw(); }); } }, 'Heute anziehen'),
        h('button.btn', { onclick: next }, 'Nächstes Outfit')),
      h('div.opts', null,
        state.profile.occasions && h('div.chips', { role: 'group', 'aria-label': 'Anlass' }, chip('Jeder Anlass', !P.occasion, () => set('occasion', '')), OCCASIONS.map(x => chip(x, P.occasion === x, () => set('occasion', x)))),
        h('div.chips', { role: 'group', 'aria-label': 'Saison' }, [['auto', `Jetzt (${currentSeason()})`], ...SEASONS.filter(s => s !== currentSeason()).map(s => [s, s]), ['alle', 'Ganzes Jahr']].map(([v, t]) => chip(t, P.season === v, () => set('season', v)))),
        h('div.chips', null, chip('Mit Jacke', P.layer, () => set('layer', !P.layer)), chip('Mit Accessoire', P.accessory, () => set('accessory', !P.accessory)),
          m.pins.size > 0 && chip(m.pins.size === 1 ? '1 Teil wird behalten, lösen' : m.pins.size + ' Teile werden behalten, lösen', false, () => { m.pins.clear(); fresh(); }))),
    ), h('section.more', null,
      h('div.head', null, h('h2', null, 'Weitere Vorschläge'), h('button.link', { onclick: fresh }, 'Neu mischen')),
      h('div.strip', null, m.list.map((v, i) => h('button.mini', { 'aria-pressed': String(i === m.at), 'aria-label': `Vorschlag ${i + 1}: ` + v.items.map(label).join(', '), onclick: () => { show(i); scrollTo({ top: 0, behavior: 'smooth' }); } }, v.items.map(x => picture(x))))),
      state.wears.length > 0 && [h('h2', null, 'Zuletzt getragen'), h('div.worn', null, state.wears.slice(0, 12).map(w => h('div.wornrow', null,
        h('time', null, new Date(w.at).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })),
        h('div', null, w.items.map(id => live.get(id)).filter(Boolean).map(i => picture(i, 'thumb', label(i)))),
        h('button.iconbtn', { 'aria-label': 'Eintrag entfernen', onclick: async () => { await unwear(w.id); draw(); } }, icon('close')))))]));
  }

  function empty(missing) {
    const fixed = m.pins.size > 0, filtered = state.items.length > 0 && missing.every(r => state.items.some(i => roleOf(i) === r));
    const need = missing.map(r => ({ top: 'ein Oberteil', bottom: 'ein Unterteil', shoes: 'ein Paar Schuhe' })[r]), list = need.length > 1 ? need.slice(0, -1).join(', ') + ' und ' + need.at(-1) : need[0];
    return h('section.empty', null,
      h('h1', null, !state.items.length ? `${state.profile.name}, dein Schrank ist noch leer` : filtered ? 'Mit diesen Filtern geht kein Outfit auf' : 'Fast geschafft'),
      h('p', null, filtered ? `Für Saison${state.profile.occasions ? ' und Anlass' : ''} fehlt ${list}. Lockere die Filter oder füge ein passendes Teil hinzu.` : `Für das erste Outfit fehlt noch ${list}.`),
      h('div.row', null, h('a.btn.main', { href: '#/neu' }, icon('plus'), 'Kleidung hinzufügen'),
        filtered && h('button.btn', { onclick: () => { Object.assign(P, { season: 'alle', occasion: '' }); savePrefs(); m.pins.clear(); fresh(); } }, 'Alle Filter aufheben'),
        !filtered && fixed && h('button.btn', { onclick: () => { m.pins.clear(); fresh(); } }, 'Behaltenes Teil lösen')));
  }
  m.list.length ? draw() : fresh();
  return el;
}
