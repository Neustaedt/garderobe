// Kleidung hinzufügen und bearbeiten: Foto, Freistellung, Farben, Angaben.
import { h, put, icon, chip, dot, toast, confirmBox } from '../ui.js';
import { state, saveItem } from '../store.js';
import { uid, image } from '../db.js';
import { loadPhoto, workImage, alphaMask, flatten, buildImages, unpackMask } from '../images.js';
import { analyse } from '../vision/index.js';
import { typesFor, ROLES, OCCASIONS, SEASONS, PATTERNS } from '../config.js';
import { PALETTE, COLOR, nearest, makeColor } from '../color/palette.js';
import { go } from '../app.js';

export default async function ({ args: [id], route }) {
  const old = route === 'bearbeiten' ? state.items.find(i => i.id === id) : null;
  if (route === 'bearbeiten' && !old) return h('section.empty', null, h('h1', null, 'Dieses Teil gibt es nicht mehr'), h('a.btn', { href: '#/schrank' }, 'Zum Kleiderschrank'));
  const blank = () => ({ type: '', main: null, second: null, touched: {}, occasions: [], seasons: [], pattern: '', note: '' });
  let d = old ? { ...structuredClone(old), touched: { main: true, second: true } } : blank();
  let photo, img, mask, hint, tool = '', busy = false, dirty = false, picker = '', unsure = false, job = 0, queue = [], total = 0, warn = '';
  const el = h('div.editor'), cv = h('canvas', { 'aria-label': 'Foto des Kleidungsstücks' }), cx = cv.getContext('2d');
  const onFiles = async e => { const f = [...e.target.files]; e.target.value = ''; if (!f.length) return; if (photo && !old) { if (!await save(true)) return; } if (old) queue = []; else queue = f.slice(1); total = old ? 1 : f.length; await take(f[0]); };
  const cam = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onchange: onFiles }), gal = h('input', { type: 'file', accept: 'image/*', multiple: !old, hidden: true, onchange: onFiles });
  const left = h('section.photo'), form = h('section.panel');

  async function take(file) {
    const keep = d; if (!old) { d = blank(); d.type = ''; } else d = { ...keep, touched: {} };
    mask = hint = null; tool = picker = warn = ''; busy = true; photo = null; draw();
    try { photo = await loadPhoto(file); } catch (e) { busy = false; draw(); return toast(e.message); }
    img = workImage(photo); dirty = true; const a = alphaMask(img);
    if (a) { mask = a; flatten(photo); img = workImage(photo); await run({ mode: 'colors', mask: a }); } else await run({ mode: 'auto' });
  }
  async function run(j) {
    const my = ++job; busy = true; paint(); tools(); let r;
    try { r = await analyse({ img, ...j }); } catch (e) { if (my === job) { busy = false; draw(); } throw e; }
    if (my !== job) return; busy = false; mask = r.mask || null; unsure = r.unsure; dirty = true;
    if (r.colors) { if (!d.touched.main) d.main = makeColor(r.colors.main); if (!d.touched.second) { const s = r.colors.second && makeColor(r.colors.second); d.second = s && s.id !== d.main.id ? s : null; } }
    draw();
  }

  // Foto zeichnen: Kleidungsstück deckend, Hintergrund nur angedeutet
  let stroke = null;
  function paint() {
    if (!photo) return; const s = Math.min(1, 1000 / Math.max(photo.width, photo.height)), w = Math.round(photo.width * s), hh = Math.round(photo.height * s);
    if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
    cx.clearRect(0, 0, w, hh);
    if (mask && tool !== 'lasso') {
      cx.globalAlpha = tool ? 0.42 : 0.14; cx.drawImage(photo, 0, 0, w, hh); cx.globalAlpha = 1;
      const m = document.createElement('canvas'); m.width = img.width; m.height = img.height; const mi = new ImageData(img.width, img.height); for (let i = 0; i < mask.length; i++) mi.data[i * 4 + 3] = mask[i] * 255; m.getContext('2d').putImageData(mi, 0, 0);
      const o = document.createElement('canvas'); o.width = w; o.height = hh; const ox = o.getContext('2d'); ox.drawImage(m, 0, 0, w, hh); ox.globalCompositeOperation = 'source-in'; ox.drawImage(photo, 0, 0, w, hh); cx.drawImage(o, 0, 0);
    } else cx.drawImage(photo, 0, 0, w, hh);
    if (stroke?.length) {
      const k = w / img.width; cx.lineCap = cx.lineJoin = 'round'; cx.beginPath(); stroke.forEach(([x, y], i) => i ? cx.lineTo(x * k, y * k) : cx.moveTo(x * k, y * k));
      if (tool === 'lasso') { cx.lineWidth = 7; cx.strokeStyle = '#fff'; cx.stroke(); cx.lineWidth = 3.5; } else { cx.lineWidth = brush() * 2 * k; cx.globalAlpha = 0.6; if (stroke.length === 1) cx.lineTo(stroke[0][0] * k + 0.1, stroke[0][1] * k); }
      cx.strokeStyle = tool === 'weg' ? '#d2354a' : getComputedStyle(document.documentElement).getPropertyValue('--accent'); cx.stroke(); cx.globalAlpha = 1;
    }
  }
  const brush = () => Math.max(img.width, img.height) * 0.022;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * img.width, (e.clientY - r.top) / r.height * img.height]; };
  cv.addEventListener('pointerdown', e => {
    if (!tool || busy) return; e.preventDefault(); const p = pos(e);
    if (tool === 'pipette') { // Mittelwert einer kleinen Fläche
      let r = 0, g = 0, b = 0, n = 0; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const X = p[0] + x | 0, Y = p[1] + y | 0; if (X < 0 || Y < 0 || X >= img.width || Y >= img.height) continue; const q = (Y * img.width + X) * 4; r += img.data[q]; g += img.data[q + 1]; b += img.data[q + 2]; n++; }
      if (n) setColor(makeColor('#' + [r, g, b].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join(''))); return;
    }
    cv.setPointerCapture(e.pointerId); stroke = [p]; paint();
  });
  cv.addEventListener('pointermove', e => { if (stroke) { for (const c of e.getCoalescedEvents?.() || [e]) stroke.push(pos(c)); paint(); } });
  cv.addEventListener('pointercancel', () => { stroke = null; paint(); });
  cv.addEventListener('pointerup', () => {
    if (!stroke) return; const s = stroke, W = img.width, H = img.height; stroke = null;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; x.beginPath(); s.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b));
    if (tool === 'lasso') { x.closePath(); x.fill(); x.lineWidth = 2; x.stroke(); } else { if (s.length === 1) x.lineTo(s[0][0] + 0.1, s[0][1]); x.lineWidth = brush() * 2; x.stroke(); }
    const px = x.getImageData(0, 0, W, H).data, on = i => px[i * 4 + 3] > 127;
    if (tool === 'lasso') {
      const start = new Uint8Array(W * H); let n = 0; hint = new Uint8Array(W * H); for (let i = 0; i < start.length; i++) if (on(i)) { start[i] = 1; n++; } else hint[i] = 2;
      if (n < W * H * 0.01) { hint = null; toast('Fahre einmal ganz um das Kleidungsstück herum.'); return paint(); }
      tool = ''; run({ mode: 'lasso', hint, start });
    } else {
      hint ||= new Uint8Array(W * H); mask ||= new Uint8Array(W * H).fill(1); const v = tool === 'dazu' ? 1 : 2; for (let i = 0; i < hint.length; i++) if (on(i)) hint[i] = v;
      run({ mode: 'brush', hint, start: mask });
    }
  });

  const bar = h('div.toolbar');
  function tools() {
    const t = (k, ic, name, fn) => h('button', { type: 'button', 'aria-pressed': String(tool === k && !!k), disabled: busy, onclick: fn || (() => { tool = tool === k ? '' : k; tools(); paint(); }) }, icon(ic), name);
    cv.classList.toggle('active', !!tool); left.classList.toggle('busy', busy);
    put(bar, t('', 'wand', 'Automatisch', () => { tool = ''; hint = null; run({ mode: 'auto' }); }), t('lasso', 'lasso', 'Umfahren'), t('dazu', 'plus', 'Dazu'), t('weg', 'minus', 'Weg'), t('', 'frame', 'Ganzes Foto', () => { tool = ''; hint = mask = null; run({ mode: 'colors' }); }));
    say.textContent = busy ? 'Umriss und Farben werden erkannt …' : tool === 'lasso' ? 'Fahre mit dem Finger einmal um das Kleidungsstück.' : tool === 'dazu' ? 'Übermale, was noch zur Kleidung gehört.' : tool === 'weg' ? 'Übermale, was nicht zur Kleidung gehört.' : tool === 'pipette' ? 'Tippe auf die Farbe im Foto.' : unsure ? 'Der Umriss ist unsicher. Am besten einmal mit „Umfahren“ markieren.' : mask ? 'Stimmt der Umriss? Sonst hier nachbessern.' : 'Das ganze Foto wird verwendet.';
  }
  const say = h('p.say', { 'aria-live': 'polite' });
  function setColor(c) { d[picker] = c; d.touched[picker] = true; if (picker === 'main' && d.second?.id === c?.id) d.second = null; dirty = true; picker = ''; if (tool === 'pipette') tool = ''; draw(); }

  function draw() {
    put(left, ...photo ? [h('div.canvas', null, cv), say, bar] : busy ? [h('p.say', null, 'Foto wird geladen …')] : [h('div.start', null, h('h1', null, 'Neues Kleidungsstück'), h('p', null, 'Am besten flach auf einen einfarbigen Untergrund legen, der sich von der Kleidung abhebt.'),
      h('button.btn.main.big', { onclick: () => cam.click() }, icon('camera'), 'Foto aufnehmen'), h('button.btn.big', { onclick: () => gal.click() }, icon('photo'), 'Aus Fotos wählen'), h('p.quiet', null, 'Du kannst mehrere Fotos auf einmal wählen.'))]);
    el.classList.toggle('empty-photo', !photo);
    if (photo) { tools(); paint(); }
    if (!photo) { put(form, ); return; }
    const types = typesFor(state.profile.id), tog = (k, v) => { const a = d[k], i = a.indexOf(v); i < 0 ? a.push(v) : a.splice(i, 1); dirty = true; draw(); };
    const swatch = (k, t) => h('button.colbtn', { type: 'button', 'aria-expanded': String(picker === k), onclick: () => { picker = picker === k ? '' : k; if (tool === 'pipette') tool = ''; draw(); form.querySelector('.picker')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, d[k] ? dot(d[k].hex) : h('i.dot.none'), h('span', null, h('small', null, t), d[k] ? COLOR[d[k].id].name : busy ? '…' : 'Keine'));
    const y = form.scrollTop;
    put(form, 
      total > 1 && h('p.quiet', null, `Foto ${total - queue.length} von ${total}`),
      h('h2', null, 'Was ist es?'), warn && h('p.warn', { role: 'alert' }, warn),
      Object.keys(ROLES).filter(r => types.some(t => t.role === r)).map(r => h('div.chips.tight', { role: 'group', 'aria-label': ROLES[r] }, types.filter(t => t.role === r).map(t => chip(t.name, d.type === t.id, () => { d.type = t.id; warn = ''; dirty = true; draw(); })))),
      h('h2', null, 'Farben'), h('div.row', null, swatch('main', 'Hauptfarbe'), swatch('second', 'Nebenfarbe')),
      picker && h('div.picker', null,
        h('div.chips.tight', null, h('button.chip', { type: 'button', 'aria-pressed': String(tool === 'pipette'), onclick: () => { tool = tool === 'pipette' ? '' : 'pipette'; tools(); paint(); cv.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, icon('drop'), 'Aus dem Foto'), picker === 'second' && chip('Keine', !d.second, () => setColor(null)),
          d[picker] && nearest(d[picker].hex, 4).filter(c => c.id !== d[picker].id).map(c => chip(c.name, false, () => setColor({ hex: c.hex, id: c.id }), dot(c.hex)))),
        h('div.palette', null, PALETTE.map(c => h('button', { type: 'button', title: c.name, 'aria-label': c.name, 'aria-pressed': String(d[picker]?.id === c.id), style: { '--c': c.hex }, onclick: () => setColor({ hex: c.hex, id: c.id }) })))),
      state.profile.occasions && [h('h2', null, 'Anlass ', h('small', null, 'ohne Auswahl passt es immer')), h('div.chips.tight', null, OCCASIONS.map(o => chip(o, d.occasions.includes(o), () => tog('occasions', o))))],
      h('h2', null, 'Saison ', h('small', null, 'freiwillig')), h('div.chips.tight', null, SEASONS.map(s => chip(s, d.seasons.includes(s), () => tog('seasons', s)))),
      h('h2', null, 'Muster ', h('small', null, 'freiwillig')), h('div.chips.tight', null, PATTERNS.map(p => chip(p, d.pattern === p, () => { d.pattern = d.pattern === p ? '' : p; dirty = true; draw(); }))),
      h('h2', null, h('label', { for: 'note' }, 'Notiz ', h('small', null, 'freiwillig'))), h('textarea', { id: 'note', rows: '2', maxlength: '500', value: d.note, oninput: e => { d.note = e.target.value; dirty = true; } }),
      h('div.row.acts.sticky', null, h('button.btn.main', { disabled: busy, onclick: async () => { if (await save()) { if (queue.length) take(queue.shift()); else go(old ? 'teil/' + old.id : 'schrank'); } } }, queue.length ? 'Speichern und weiter' : 'Speichern'),
        !old && !queue.length && h('button.btn', { disabled: busy, onclick: () => { if (ready()) cam.click(); } }, icon('camera'), 'Speichern, nächstes Foto'),
        old && h('button.btn', { disabled: busy, onclick: () => gal.click() }, 'Foto ersetzen'),
        h('button.btn.plain', { onclick: async () => { if (!dirty || await confirmBox(old ? 'Änderungen verwerfen?' : 'Nicht speichern?', queue.length ? 'Dieses Foto und die restlichen ausgewählten Fotos werden verworfen.' : 'Deine Eingaben gehen verloren.', 'Verwerfen')) go(old ? 'teil/' + old.id : 'schrank'); } }, 'Abbrechen')));
    form.scrollTop = y;
  }
  function ready() {
    warn = !d.type ? 'Wähle zuerst die Kleidungsart.' : !d.main ? 'Wähle eine Hauptfarbe.' : ''; if (!warn) return true;
    draw(); form.querySelector('.warn').scrollIntoView({ block: 'center', behavior: 'smooth' }); return false;
  }
  let saving = false;
  async function save() {
    if (saving || busy || !ready()) return false; saving = true;
    try {
      const { touched, ...rest } = d, now = Date.now(), item = { ...rest, id: old?.id || uid(), profile: state.profile.id, cut: !!mask, createdAt: old?.createdAt || now, updatedAt: now };
      await saveItem(item, await buildImages(photo, mask, img.width, img.height)); dirty = false; if (!old) toast('Gespeichert.'); return true;
    } finally { saving = false; }
  }
  el.append(left, form, cam, gal);
  if (old) { const p = await image(old.id, 'photo'), m = await image(old.id, 'mask'); photo = await loadPhoto(new Blob([p.buf], { type: p.type })); img = workImage(photo); if (m && m.w === img.width && m.h === img.height) mask = unpackMask(m); }
  draw();
  return { el, leave: () => { job++; }, unsaved: () => dirty || queue.length > 0 };
}
