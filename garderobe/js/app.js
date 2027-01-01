import { PROFILES } from './config.js';
import { h, put, icon, toast, confirmBox } from './ui.js';
import { state, useProfile } from './store.js';
import { meta } from './db.js';

const ROUTES = { outfits: () => import('./views/outfits.js'), schrank: () => import('./views/wardrobe.js'), teil: () => import('./views/item.js'), neu: () => import('./views/editor.js'), bearbeiten: () => import('./views/editor.js'), farben: () => import('./views/colors.js'), mehr: () => import('./views/settings.js') };
const NAV = [['outfits', 'Outfits'], ['schrank', 'Kleiderschrank'], ['farben', 'Farben']];
const view = document.getElementById('view'), bar = document.getElementById('bar');
let leave, unsaved, turn = 0;

export const go = path => { if (location.hash === '#/' + path) render(); else location.hash = '#/' + path; };

async function switchTo(id) {
  if (id === state.profile.id) return;
  await useProfile(id);
  const r = location.hash.slice(2).split('/')[0]; ['teil', 'bearbeiten', 'neu'].includes(r) ? go('schrank') : render();
}
function drawBar(route) {
  const on = { teil: 'schrank', neu: 'schrank', bearbeiten: 'schrank' }[route] || route;
  put(bar, 
    h('div.who', { role: 'group', 'aria-label': 'Profil' }, Object.values(PROFILES).map(p => h('button', { 'aria-pressed': String(p.id === state.profile.id), onclick: () => switchTo(p.id) }, p.name))),
    h('nav', { 'aria-label': 'Bereiche' }, NAV.map(([id, t]) => h('a', { href: '#/' + id, 'aria-current': on === id ? 'page' : null }, t))),
    h('div.tools', null, h('a.add', { href: '#/neu' }, icon('plus'), h('span', null, 'Hinzufügen')), h('a.iconbtn', { href: '#/mehr', 'aria-label': 'Sicherung und Einstellungen' }, icon('gear'))));
}
async function render() {
  const [route, ...args] = (location.hash.slice(2) || 'outfits').split('/'), r = ROUTES[route] ? route : 'outfits', my = ++turn;
  const mod = await ROUTES[r](); if (my !== turn) return;
  leave?.(); leave = unsaved = null; drawBar(r); view.className = 'v-' + r;
  const out = await mod.default({ args, route: r }); if (my !== turn) { out.leave?.(); return; }
  put(view, out.el || out); leave = out.leave; unsaved = out.unsaved; scrollTo(0, 0);
}
// Ungespeicherte Eingaben nicht durch einen Tipp auf die Leiste verlieren
bar.addEventListener('click', async e => {
  const t = e.target.closest('a,button'); if (!t || !unsaved?.()) return;
  e.preventDefault(); e.stopPropagation();
  if (await confirmBox('Nicht speichern?', 'Deine Eingaben zu diesem Kleidungsstück gehen verloren.', 'Verwerfen')) { unsaved = null; t.click(); }
}, true);
addEventListener('hashchange', render);
addEventListener('unhandledrejection', e => toast(e.reason?.name === 'QuotaExceededError' ? 'Der Speicher des Geräts ist voll. Bitte Platz schaffen und erneut speichern.' : 'Das hat nicht geklappt: ' + (e.reason?.message || e.reason)));

(async () => {
  await useProfile(await meta.get('profile') || 'nic'); await render();
  navigator.storage?.persist?.(); // bittet das Gerät, die Daten nicht automatisch zu löschen
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => { });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Eine neue Version ist bereit.', 'Neu laden', () => location.reload()); });
  }
})();
