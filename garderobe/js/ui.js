// Kleine Helfer für die Oberfläche.
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k in el && typeof v !== 'string' || k === 'value') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false));
  return el;
}
/** Ersetzt den Inhalt eines Elements. Listen werden aufgelöst, leere Werte übersprungen. */
export const put = (el, ...kids) => el.replaceChildren(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false));
const PATHS = {
  plus: 'M12 5v14M5 12h14', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', pin: 'M8 10V7a4 4 0 0 1 8 0v3M6 10h12v9H6z', swap: 'M4 8h13l-3-3M20 16H7l3 3',
  camera: 'M4 8h4l1.5-2.5h5L16 8h4v11H4zM12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z', photo: 'M4 5h16v14H4zM4 16l4.5-4.5L13 16l3-3 4 4M15.5 9.2h.01', back: 'M14 6l-6 6 6 6', close: 'M6 6l12 12M18 6L6 18',
  lasso: 'M12 5c5 0 8 2 8 5s-3 5-8 5-8-2-8-5 3-5 8-5zM7 14c-2 2 1 3 0 6', wand: 'M5 19L16 8M14 4v3M19 9h-3M18 5l-1 1', check: 'M5 12.5l4.5 4.5L19 7.5', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', edit: 'M5 19l1-4L16 5l3 3L9 18z', minus: 'M5 12h14', frame: 'M4 4h16v16H4z', drop: 'M14 5l5 5M12 7l5 5-8 8H4v-5z', eye: 'M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
};
export function icon(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', PATHS[n]); s.append(p); return s; }

let timer;
export function toast(text, action, run) {
  const t = document.getElementById('toast'); clearTimeout(timer);
  put(t, h('span', null, text), action ? h('button', { onclick: () => { t.className = ''; run(); } }, action) : '');
  t.className = 'on'; timer = setTimeout(() => t.className = '', action ? 6500 : 3200);
}
export function confirmBox(title, text, yes) {
  return new Promise(ok => {
    const d = h('dialog.ask', { onclose: () => { d.remove(); ok(d.returnValue === 'ja'); } },
      h('h2', null, title), h('p', null, text), h('div.row', null, h('button.btn', { onclick: () => d.close('') }, 'Abbrechen'), h('button.btn.danger', { onclick: () => d.close('ja') }, yes)));
    document.body.append(d); d.showModal();
  });
}
export const chip = (label, on, onclick, extra) => h('button.chip', { type: 'button', 'aria-pressed': String(!!on), onclick }, extra, label);
export const dot = (hex, hex2) => h('i.dot', { style: { '--c': hex, '--d': hex2 || hex } });
