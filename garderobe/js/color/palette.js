// Benannte Kleidungsfarben. group dient dem Filter, neutral markiert Farben, die fast alles tragen.
import { hexToLab, deltaE } from './space.js';
const P = (id, name, hex, group, temp, neutral = false) => ({ id, name, hex, group, temp, neutral, lab: hexToLab(hex) });
export const PALETTE = [
  P('schwarz', 'Schwarz', '#17171a', 'Schwarz', 0, true), P('anthrazit', 'Anthrazit', '#3b3c40', 'Grau', 0, true),
  P('grau', 'Grau', '#808287', 'Grau', 0, true), P('hellgrau', 'Hellgrau', '#bdbfc2', 'Grau', 0, true),
  P('weiss', 'Weiß', '#f5f5f3', 'Weiß', 0, true), P('creme', 'Creme', '#efe6d2', 'Weiß', 1, true),
  P('beige', 'Beige', '#d2bf9f', 'Beige', 1, true), P('taupe', 'Taupe', '#8f8072', 'Beige', 1, true),
  P('camel', 'Camel', '#b98a54', 'Braun', 1, true), P('cognac', 'Cognac', '#8f5330', 'Braun', 1, true),
  P('braun', 'Braun', '#5f4030', 'Braun', 1, true), P('dunkelbraun', 'Dunkelbraun', '#372720', 'Braun', 1, true),
  P('navy', 'Navy', '#1c2742', 'Blau', -1, true), P('jeansblau', 'Jeansblau', '#4c6688', 'Blau', -1, true),
  P('hellblau', 'Hellblau', '#a9c4de', 'Blau', -1), P('blau', 'Blau', '#2b5cab', 'Blau', -1), P('kobalt', 'Kobaltblau', '#1f3fbf', 'Blau', -1),
  P('petrol', 'Petrol', '#17505a', 'Türkis', -1), P('tuerkis', 'Türkis', '#2fa3a3', 'Türkis', -1), P('mint', 'Mint', '#b4dcc8', 'Türkis', -1),
  P('gruen', 'Grün', '#2f8049', 'Grün', -1), P('dunkelgruen', 'Dunkelgrün', '#1f3d2e', 'Grün', -1), P('hellgruen', 'Hellgrün', '#7dbb3c', 'Grün', 1),
  P('salbei', 'Salbei', '#9caa90', 'Grün', 0), P('oliv', 'Oliv', '#62653a', 'Grün', 1), P('khaki', 'Khaki', '#a09a70', 'Grün', 1),
  P('hellgelb', 'Hellgelb', '#f5e7a0', 'Gelb', 1), P('gelb', 'Gelb', '#f1cf3a', 'Gelb', 1), P('senf', 'Senfgelb', '#c6952a', 'Gelb', 1),
  P('aprikose', 'Apricot', '#f3bf97', 'Orange', 1), P('orange', 'Orange', '#e5782a', 'Orange', 1), P('rost', 'Rostrot', '#a94f2b', 'Orange', 1),
  P('koralle', 'Koralle', '#ec7863', 'Rot', 1), P('rot', 'Rot', '#c4212e', 'Rot', 1), P('bordeaux', 'Bordeaux', '#64202f', 'Rot', 1),
  P('altrosa', 'Altrosa', '#c79696', 'Rosa', 1), P('rosa', 'Rosa', '#efc2cb', 'Rosa', 0), P('pink', 'Pink', '#d93b80', 'Rosa', -1),
  P('flieder', 'Flieder', '#bda9d6', 'Lila', -1), P('lila', 'Lila', '#6d4191', 'Lila', -1), P('aubergine', 'Aubergine', '#41243f', 'Lila', -1),
];
export const COLOR = Object.fromEntries(PALETTE.map(c => [c.id, c]));
export const GROUPS = { Schwarz: '#17171a', Grau: '#8c8e93', Weiß: '#f5f5f3', Beige: '#cfbd9f', Braun: '#744a30', Blau: '#2b5cab', Türkis: '#2b9193', Grün: '#3b7d4b', Gelb: '#eac23a', Orange: '#dd722c', Rot: '#bd2430', Rosa: '#e7a3b5', Lila: '#7a52a0' };
export function nearest(hex, n = 1) {
  const l = hexToLab(hex), s = PALETTE.map(c => [deltaE(l, c.lab), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return n === 1 ? s[0] : s.slice(0, n);
}
export const makeColor = hex => ({ hex, id: nearest(hex).id });
