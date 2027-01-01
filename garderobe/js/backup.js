// Sicherung als gewöhnliche ZIP-Datei (unkomprimiert, da Fotos bereits komprimiert sind).
import { items, wears, image } from './db.js';
import { PROFILES, TYPES, OCCASIONS, SEASONS, PATTERNS } from './config.js';
import { makeColor } from './color/palette.js';
const KINDS = { photo: 'jpg', cut: '', thumb: '', mask: 'bin' }, ext = t => t === 'image/png' ? 'png' : 'jpg';
const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n; });
const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return ~c >>> 0; };
const rec = (...f) => { const b = new DataView(new ArrayBuffer(f.reduce((a, [n]) => a + n, 0))); let o = 0; for (const [n, v] of f) { n === 4 ? b.setUint32(o, v, true) : b.setUint16(o, v, true); o += n; } return b.buffer; };

function zipper() {
  const parts = [], dir = []; let pos = 0;
  return {
    add(name, buf) { const n = new TextEncoder().encode(name), d = new Uint8Array(buf), c = crc(d), head = rec([4, 0x04034b50], [2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, c], [4, d.length], [4, d.length], [2, n.length], [2, 0]); parts.push(head, n, new Blob([buf]));
      dir.push(rec([4, 0x02014b50], [2, 20], [2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, c], [4, d.length], [4, d.length], [2, n.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]), n); pos += 30 + n.length + d.length; },
    file(name) { const size = dir.reduce((a, b) => a + b.byteLength, 0), n = dir.length / 2; return new File([...parts, ...dir, rec([4, 0x06054b50], [2, 0], [2, 0], [2, n], [2, n], [4, size], [4, pos], [2, 0])], name, { type: 'application/zip' }); },
  };
}
async function unzip(file) {
  const tail = new DataView(await file.slice(Math.max(0, file.size - 66000)).arrayBuffer()); let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Das ist keine Sicherungsdatei.');
  const n = tail.getUint16(e + 10, true), at = tail.getUint32(e + 16, true), d = new DataView(await file.slice(at, at + tail.getUint32(e + 12, true)).arrayBuffer()), out = new Map(); let p = 0;
  for (let i = 0; i < n; i++) { const nl = d.getUint16(p + 28, true), name = new TextDecoder().decode(new Uint8Array(d.buffer, p + 46, nl)), size = d.getUint32(p + 20, true), pos = d.getUint32(p + 42, true), method = d.getUint16(p + 10, true);
    out.set(name.split('/').slice(-2).join('/'), async () => { if (method) throw new Error('Diese ZIP-Datei wurde verändert. Bitte die ursprüngliche Sicherung wählen.'); const l = new DataView(await file.slice(pos, pos + 30).arrayBuffer()), s = pos + 30 + l.getUint16(26, true) + l.getUint16(28, true); return file.slice(s, s + size).arrayBuffer(); });
    p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); }
  return out;
}

export async function exportAll(progress = () => { }) {
  const z = zipper(), data = { format: 'garderobe', version: 1, items: [], wears: [] };
  for (const p in PROFILES) { data.items.push(...await items.list(p)); data.wears.push(...await wears.list(p)); }
  let k = 0;
  for (const i of data.items) { for (const kind in KINDS) { const r = await image(i.id, kind); if (r) kind === 'mask' ? z.add(`${i.id}/mask-${r.w}x${r.h}.bin`, r.bits) : z.add(`${i.id}/${kind}.${ext(r.type)}`, r.buf); } progress(Math.round(++k / data.items.length * 100)); }
  z.add('garderobe/daten.json', new TextEncoder().encode(JSON.stringify(data)).buffer);
  const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
  return z.file(`Garderobe-Sicherung-${day}.zip`);
}
const ID = /^[a-z0-9]{6,40}$/, HEX = /^#[0-9a-f]{6}$/i, color = c => c && HEX.test(c.hex) ? { ...makeColor(c.hex), ...(c.id && makeColor(c.hex).id !== c.id && /^[a-z]+$/.test(c.id) ? { id: c.id } : {}) } : null;
export async function importAll(file) {
  const { COLOR } = await import('./color/palette.js'), z = await unzip(file), j = z.get('garderobe/daten.json'); if (!j) throw new Error('In dieser ZIP-Datei ist keine Garderobe-Sicherung.');
  const data = JSON.parse(new TextDecoder().decode(await j())); let n = 0; if (data.format !== 'garderobe') throw new Error('Unbekanntes Format.');
  const col = c => { const r = color(c); if (r && !COLOR[r.id]) r.id = makeColor(r.hex).id; return r; }, pick = (a, all) => Array.isArray(a) ? a.filter(x => all.includes(x)) : [];
  for (const i of data.items) {
    const main = col(i.main); if (!ID.test(i.id) || !PROFILES[i.profile] || !TYPES[i.type] || !main) continue;
    const im = { photo: null, cut: null, thumb: null, mask: null };
    for (const [name, get] of z) { if (!name.startsWith(i.id + '/')) continue; const f = name.split('/')[1], m = f.match(/^mask-(\d+)x(\d+)\.bin$/); if (m) im.mask = { w: +m[1], h: +m[2], bits: await get() }; else { const q = f.match(/^(photo|cut|thumb)\.(jpg|png)$/); if (q) im[q[1]] = { type: q[2] === 'png' ? 'image/png' : 'image/jpeg', buf: await get() }; } }
    if (!im.cut || !im.thumb) continue;
    await items.save({ id: i.id, profile: i.profile, type: i.type, main, second: col(i.second), occasions: pick(i.occasions, OCCASIONS), seasons: pick(i.seasons, SEASONS), pattern: PATTERNS.includes(i.pattern) ? i.pattern : '', note: String(i.note || '').slice(0, 500), cut: !!i.cut, createdAt: +i.createdAt || Date.now(), updatedAt: +i.updatedAt || Date.now() }, im); n++;
  }
  for (const w of data.wears || []) if (ID.test(w.id) && PROFILES[w.profile] && Array.isArray(w.items) && +w.at) await wears.add({ id: w.id, profile: w.profile, at: +w.at, key: String(w.key), items: w.items.filter(x => ID.test(x)) });
  return n;
}
