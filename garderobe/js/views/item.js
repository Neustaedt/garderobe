import { h, put, icon, dot, confirmBox, toast } from '../ui.js';
import { state, removeItem, label } from '../store.js';
import { picture } from '../images.js';
import { TYPES, roleOf } from '../config.js';
import { COLOR } from '../color/palette.js';
import { itemPair } from '../color/harmony.js';
import { pinItem } from './outfits.js';
import { go } from '../app.js';
export default function ({ args: [id] }) {
  const i = state.items.find(x => x.id === id); if (!i) return h('section.empty', null, h('h1', null, 'Dieses Teil gibt es nicht mehr'), h('a.btn', { href: '#/schrank' }, 'Zum Kleiderschrank'));
  const r = roleOf(i), body = ['top', 'bottom', 'onepiece'], clash = x => roleOf(x) === r || (r === 'onepiece' && body.includes(roleOf(x))) || (roleOf(x) === 'onepiece' && body.includes(r));
  const mates = state.items.filter(x => !clash(x)).map(x => [itemPair(i, x), x]).filter(x => x[0] >= 74).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]);
  const worn = state.wears.filter(w => w.items.includes(i.id)), row = (k, v) => v && [h('dt', null, k), h('dd', null, v)];
  const col = c => c && h('span.col', null, dot(c.hex), COLOR[c.id].name);
  return h('div.item', null, h('section.stage', null, picture(i, 'cut', label(i))), h('section.panel', null,
    h('a.link.back', { href: '#/schrank' }, icon('back'), 'Kleiderschrank'), h('h1', null, TYPES[i.type].name),
    h('dl', null, row('Hauptfarbe', col(i.main)), row('Nebenfarbe', col(i.second)), row('Muster', i.pattern), row('Saison', i.seasons.join(', ')), state.profile.occasions && row('Anlass', i.occasions.join(', ')), row('Notiz', i.note),
      row('Getragen', worn.length ? `${worn.length}-mal, zuletzt am ${new Date(worn[0].at).toLocaleDateString('de-DE')}` : 'Noch nie')),
    h('div.row.acts', null, h('button.btn.main', { onclick: () => { pinItem(i.id); go('outfits'); } }, 'Outfit damit'), h('a.btn', { href: '#/bearbeiten/' + i.id }, icon('edit'), 'Bearbeiten'),
      h('button.btn', { onclick: async () => { if (await confirmBox('Teil löschen?', `${label(i)} und das Foto werden endgültig entfernt.`, 'Löschen')) { await removeItem(i.id); toast('Gelöscht.'); go('schrank'); } } }, icon('trash'), 'Löschen')),
    mates.length > 0 && [h('h2', null, 'Passt farblich dazu'), h('div.strip.mates', null, mates.map(x => h('a.mate', { href: '#/teil/' + x.id, 'aria-label': label(x) }, picture(x))))]));
}
