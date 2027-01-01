import { h, put, icon, chip, dot } from '../ui.js';
import { state, label } from '../store.js';
import { picture } from '../images.js';
import { TYPES, OCCASIONS, typesFor } from '../config.js';
import { COLOR, GROUPS } from '../color/palette.js';
const F = {};
export default function () {
  const f = F[state.profile.id] ||= { type: '', color: '', occ: '' }, el = h('div.wardrobe');
  const hasColor = (i, g) => COLOR[i.main.id].group === g || (i.second && COLOR[i.second.id].group === g);
  const match = (i, x = f) => (!x.type || i.type === x.type) && (!x.color || hasColor(i, x.color)) && (!x.occ || i.occasions.includes(x.occ));
  function draw() {
    const all = state.items; if (!all.length) return put(el, h('section.empty', null, h('h1', null, 'Noch keine Kleidung'), h('p', null, 'Fotografiere ein Teil auf einem einfarbigen Untergrund. Farbe und Umriss erkennt die App selbst.'), h('a.btn.main', { href: '#/neu' }, icon('plus'), 'Kleidung hinzufügen')));
    const types = typesFor(state.profile.id).map(t => [t, all.filter(i => i.type === t.id && match(i, { ...f, type: '' })).length]).filter(([t, n]) => n || f.type === t.id);
    const groups = Object.keys(GROUPS).filter(g => g === f.color || all.some(i => hasColor(i, g))), list = all.filter(i => match(i));
    const set = (k, v) => { f[k] = f[k] === v ? '' : v; draw(); };
    put(el, h('div.filters', null,
      h('div.chips', { role: 'group', 'aria-label': 'Kleidungsart' }, chip('Alles', !f.type, () => { f.type = ''; draw(); }), types.map(([t, n]) => chip(t.name, f.type === t.id, () => set('type', t.id), null)).map((c, k) => (c.append(h('small', null, String(types[k][1]))), c))),
      h('div.chips.colors', { role: 'group', 'aria-label': 'Farbe' }, groups.map(g => h('button.sw', { 'aria-pressed': String(f.color === g), 'aria-label': g, title: g, style: { '--c': GROUPS[g] }, onclick: () => set('color', g) })), f.color && h('span', null, f.color)),
      state.profile.occasions && h('div.chips', { role: 'group', 'aria-label': 'Anlass' }, OCCASIONS.filter(o => o === f.occ || all.some(i => i.occasions.includes(o))).map(o => chip(o, f.occ === o, () => set('occ', o))))),
      list.length ? h('div.grid', null, list.map(i => h('a.tile', { href: '#/teil/' + i.id }, h('span.pic', null, picture(i, 'thumb')), h('span.cap', null, dot(i.main.hex, i.second?.hex), h('span', null, TYPES[i.type].name), h('small', null, COLOR[i.main.id].name)))))
        : h('section.empty', null, h('p', null, 'Zu diesen Filtern passt kein Teil.'), h('button.btn', { onclick: () => { Object.assign(f, { type: '', color: '', occ: '' }); draw(); } }, 'Filter aufheben')));
  }
  draw(); return el;
}
