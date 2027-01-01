import { h, put, toast } from '../ui.js';
import { state, useProfile } from '../store.js';
import { meta } from '../db.js';
import { exportAll, importAll } from '../backup.js';
import { go } from '../app.js';
export default async function () {
  const last = await meta.get('lastBackup'), est = await navigator.storage?.estimate?.().catch(() => null), offline = !!navigator.serviceWorker?.controller, fixed = await navigator.storage?.persisted?.();
  const state1 = h('div.row'), make = h('button.btn.main', { onclick: async () => {
    make.disabled = true; make.textContent = 'Wird erstellt …';
    try {
      const file = await exportAll(n => make.textContent = `Wird erstellt … ${n} %`);
      const save = async () => { try { if (navigator.canShare?.({ files: [file] }) && /iPad|iPhone|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints) await navigator.share({ files: [file] }); else { const u = URL.createObjectURL(file); h('a', { href: u, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(u), 6e4); } await meta.set('lastBackup', Date.now()); toast('Sicherung gespeichert.'); } catch (e) { if (e.name !== 'AbortError') throw e; } };
      state1.replaceChildren(h('button.btn.main', { onclick: save }, `Datei sichern (${(file.size / 1e6).toFixed(1).replace('.', ',')} MB)`));
    } finally { make.disabled = false; make.textContent = 'Sicherung erstellen'; }
  } }, 'Sicherung erstellen');
  const pick = h('input', { type: 'file', accept: '.zip,application/zip', hidden: true, onchange: async () => { const f = pick.files[0]; pick.value = ''; if (!f) return; toast('Sicherung wird eingelesen …'); const n = await importAll(f); await useProfile(state.profile.id); toast(`${n} Kleidungsstücke eingelesen.`); go('schrank'); } });
  state1.append(make);
  return h('div.settings', null, h('h1', null, 'Sicherung und Gerät'),
    h('section', null, h('h2', null, 'Sicherung'), h('p', null, 'Alle Fotos und Angaben liegen nur auf diesem Gerät. Wird die App vom Home-Bildschirm gelöscht, sind sie weg. Lege deshalb ab und zu eine Sicherung in der Dateien-App ab.'),
      h('p', null, last ? `Letzte Sicherung: ${new Date(last).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Bisher gibt es keine Sicherung.'), state1,
      h('p', null, 'Eine Sicherung enthält beide Profile. Beim Einlesen werden fehlende Teile ergänzt und gleiche ersetzt, nichts wird gelöscht.'), h('div.row', null, h('button.btn', { onclick: () => pick.click() }, 'Sicherung einlesen'), pick)),
    h('section', null, h('h2', null, 'Gerät'), h('dl', null, h('dt', null, 'Ohne Internet'), h('dd', null, offline ? 'Bereit' : 'Noch nicht eingerichtet. Seite einmal neu laden; nötig ist eine https-Adresse oder localhost.'),
      h('dt', null, 'Dauerhafter Speicher'), h('dd', null, fixed ? 'Zugesichert' : 'Nicht zugesichert. App zum Home-Bildschirm hinzufügen.'), est && [h('dt', null, 'Belegt'), h('dd', null, `${(est.usage / 1e6).toFixed(0)} MB`)], h('dt', null, `Teile bei ${state.profile.name}`), h('dd', null, String(state.items.length)))));
}
