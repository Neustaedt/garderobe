// Lokale Datenbank (IndexedDB). Jede Abfrage nach Kleidung oder Getragenem verlangt ein Profil.
// items: Angaben, klein und schnell. images: Bilddaten getrennt, damit Listen sofort laden. wears: Getragenes. meta: Einstellungen.
const NAME = 'garderobe';
const MIGRATIONS = [ // Spätere Versionen hängen hier einen Schritt an, vorhandene Daten bleiben erhalten.
  db => {
    db.createObjectStore('items', { keyPath: 'id' }).createIndex('profile', 'profile');
    db.createObjectStore('images'); // Schlüssel: "<id>/photo" | "/cut" | "/thumb" | "/mask"
    db.createObjectStore('wears', { keyPath: 'id' }).createIndex('profile', 'profile');
    db.createObjectStore('meta');
  },
];
let conn;
const open = () => conn ||= new Promise((ok, no) => {
  const r = indexedDB.open(NAME, MIGRATIONS.length);
  r.onupgradeneeded = e => { for (let v = e.oldVersion; v < MIGRATIONS.length; v++) MIGRATIONS[v](r.result, r.transaction); };
  r.onsuccess = () => { const db = r.result; db.onversionchange = db.onclose = () => { db.close(); conn = null; }; ok(db); };
  r.onerror = () => { conn = null; no(r.error); };
});
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function tx(stores, mode, fn) {
  const t = (await open()).transaction(stores, mode), done = new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error || new Error('Speichern abgebrochen')); });
  done.catch(() => { }); const r = await fn(...[].concat(stores).map(s => t.objectStore(s))); await done; return r;
}
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

export const items = {
  list: async profile => (await tx('items', 'readonly', s => req(s.index('profile').getAll(profile)))).sort((a, b) => b.createdAt - a.createdAt),
  get: id => tx('items', 'readonly', s => req(s.get(id))),
  /** images: {photo, cut, thumb: {type, buf}, mask: {w, h, bits}} oder null, wenn die Bilder unverändert sind */
  save: (item, images) => tx(['items', 'images'], 'readwrite', (s, i) => { s.put(item); if (images) for (const k of ['photo', 'cut', 'thumb', 'mask']) images[k] ? i.put(images[k], item.id + '/' + k) : i.delete(item.id + '/' + k); }),
  remove: id => tx(['items', 'images'], 'readwrite', (s, i) => { s.delete(id); i.delete(IDBKeyRange.bound(id + '/', id + '/\uffff')); }),
};
export const image = (id, kind) => tx('images', 'readonly', s => req(s.get(id + '/' + kind)));
export const wears = {
  list: async profile => (await tx('wears', 'readonly', s => req(s.index('profile').getAll(profile)))).sort((a, b) => b.at - a.at),
  add: w => tx('wears', 'readwrite', s => { s.put(w); }),
  remove: id => tx('wears', 'readwrite', s => { s.delete(id); }),
};
export const meta = { get: k => tx('meta', 'readonly', s => req(s.get(k))), set: (k, v) => tx('meta', 'readwrite', s => { s.put(v, k); }) };
