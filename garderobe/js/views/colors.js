import { h, put } from '../ui.js';
import { state, label } from '../store.js';
import { picture } from '../images.js';
import { PALETTE, COLOR } from '../color/palette.js';
import { partners } from '../color/pairs.js';
import { pairScore } from '../color/harmony.js';
let sel = 'navy';
export default function () {
  const el = h('div.colors');
  const draw = () => {
    const c = COLOR[sel], by = l => partners(sel, l).map(id => COLOR[id]).sort((a, b) => PALETTE.indexOf(a) - PALETTE.indexOf(b));
    const list = (t, l) => { const p = by(l); return p.length > 0 && [h('h2', null, t), h('div.pairs', null, p.map(x => h('button.pair', { onclick: () => { sel = x.id; draw(); }, style: { '--c': c.hex, '--d': x.hex } }, h('i'), h('span', null, x.name))))]; };
    const own = state.items.map(i => [pairScore({ hex: c.hex, id: c.id }, i.main).score, i]).filter(x => x[0] >= 78).sort((a, b) => b[0] - a[0]).slice(0, 14);
    put(el, h('section.fan', { 'aria-label': 'Farbe wählen' }, PALETTE.map(x => h('button', { 'aria-pressed': String(x.id === sel), 'aria-label': x.name, title: x.name, style: { '--c': x.hex }, onclick: () => { sel = x.id; draw(); } }))),
      h('section.match', null, h('h1', null, c.name), list('Zeitlose Klassiker', 'klassiker'), list('Harmoniert gut', 'gut'), list('Besser meiden', 'meiden'),
        own.length > 0 && [h('h2', null, 'Passende Teile in deinem Schrank'), h('div.strip.mates', null, own.map(([, i]) => h('a.mate', { href: '#/teil/' + i.id, 'aria-label': label(i) }, picture(i))))]));
  };
  draw(); return el;
}
