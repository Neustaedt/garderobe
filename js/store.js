// Aktives Profil und dessen Daten im Arbeitsspeicher.
import { PROFILES, TYPES } from './config.js';
import { items, wears, meta, uid } from './db.js';
import { forget } from './images.js';
import { COLOR } from './color/palette.js';
export const state = { profile: PROFILES.nic, items: [], wears: [], prefs: {}, shown: [] };

export async function useProfile(id) {
  const p = PROFILES[id] || PROFILES.nic, [i, w, prefs, shown] = await Promise.all([items.list(p.id), wears.list(p.id), meta.get('prefs/' + p.id), meta.get('shown/' + p.id)]);
  Object.assign(state, { profile: p, items: i, wears: w, prefs: { season: 'auto', layer: true, accessory: false, occasion: '', ...prefs }, shown: shown || [] });
  document.documentElement.dataset.profile = p.id; document.querySelector('meta[name=theme-color]').content = p.themeColor;
  await meta.set('profile', p.id);
}
export const savePrefs = () => meta.set('prefs/' + state.profile.id, state.prefs);
export function markShown(keys) { state.shown = [...state.shown.filter(k => !keys.includes(k)), ...keys].slice(-60); return meta.set('shown/' + state.profile.id, state.shown); }
export async function saveItem(item, images) { await items.save(item, images); forget(item.id); const k = state.items.findIndex(x => x.id === item.id); k < 0 ? state.items.unshift(item) : state.items[k] = item; }
export async function removeItem(id) { await items.remove(id); forget(id); state.items = state.items.filter(x => x.id !== id); }
export async function wear(outfit) { const w = { id: uid(), profile: state.profile.id, at: Date.now(), key: outfit.key, items: outfit.items.map(i => i.id) }; await wears.add(w); state.wears.unshift(w); return w; }
export async function unwear(id) { await wears.remove(id); state.wears = state.wears.filter(w => w.id !== id); }
export const label = i => `${TYPES[i.type].name} in ${COLOR[i.main.id].name}`;
