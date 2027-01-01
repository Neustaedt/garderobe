// Zentrale Einstellungen. Neue Profile, Kleidungsarten oder Anlässe werden nur hier ergänzt.
export const PROFILES = {
  nic: { id: 'nic', name: 'Nic', occasions: false, themeColor: '#12305c' },
  maria: { id: 'maria', name: 'Maria', occasions: true, themeColor: '#f6e9ea' },
};
export const OCCASIONS = ['Arbeit', 'Freizeit', 'Sport', 'Ausgehen', 'Festlich', 'Zuhause'];
export const SEASONS = ['Sommer', 'Übergangszeit', 'Winter'];
export const PATTERNS = ['Einfarbig', 'Gestreift', 'Kariert', 'Gepunktet', 'Geblümt', 'Gemustert', 'Aufdruck'];

// role: Platz im Outfit. form: 0 sportlich bis 3 elegant. seasons: Annahme, falls keine Saison angegeben ist. only: nur für dieses Profil.
export const TYPES = {
  tshirt: { name: 'T-Shirt', role: 'top', form: 1 },
  top: { name: 'Top', role: 'top', form: 1.2, only: 'maria', seasons: ['Sommer', 'Übergangszeit'] },
  polo: { name: 'Poloshirt', role: 'top', form: 1.5 },
  longsleeve: { name: 'Langarmshirt', role: 'top', form: 1.2 },
  hemd: { name: 'Hemd', role: 'top', form: 2.1 },
  bluse: { name: 'Bluse', role: 'top', form: 2.2, only: 'maria' },
  pullover: { name: 'Pullover', role: 'top', form: 1.5, seasons: ['Übergangszeit', 'Winter'] },
  hoodie: { name: 'Hoodie', role: 'top', form: 0.6, seasons: ['Übergangszeit', 'Winter'] },
  jeans: { name: 'Jeans', role: 'bottom', form: 1.3 },
  hose: { name: 'Hose', role: 'bottom', form: 2 },
  shorts: { name: 'Shorts', role: 'bottom', form: 0.9, seasons: ['Sommer'] },
  jogginghose: { name: 'Jogginghose', role: 'bottom', form: 0.2 },
  rock: { name: 'Rock', role: 'bottom', form: 1.9, only: 'maria' },
  leggings: { name: 'Leggings', role: 'bottom', form: 0.4, only: 'maria' },
  kleid: { name: 'Kleid', role: 'onepiece', form: 2, only: 'maria' },
  overall: { name: 'Overall', role: 'onepiece', form: 1.7, only: 'maria' },
  sneaker: { name: 'Sneaker', role: 'shoes', form: 1 },
  schuhe: { name: 'Schuhe', role: 'shoes', form: 2 },
  stiefel: { name: 'Stiefel', role: 'shoes', form: 1.7, seasons: ['Übergangszeit', 'Winter'] },
  sandalen: { name: 'Sandalen', role: 'shoes', form: 1.2, seasons: ['Sommer'] },
  absatz: { name: 'Absatzschuhe', role: 'shoes', form: 2.6, only: 'maria' },
  jacke: { name: 'Jacke', role: 'layer', form: 1.3 },
  strickjacke: { name: 'Strickjacke', role: 'layer', form: 1.6 },
  sakko: { name: 'Sakko / Blazer', role: 'layer', form: 2.5 },
  mantel: { name: 'Mantel', role: 'layer', form: 2, seasons: ['Übergangszeit', 'Winter'] },
  weste: { name: 'Weste', role: 'layer', form: 1.5 },
  schal: { name: 'Schal', role: 'accessory', form: 1.6, seasons: ['Übergangszeit', 'Winter'] },
  kopf: { name: 'Mütze / Hut', role: 'accessory', form: 1.1 },
  guertel: { name: 'Gürtel', role: 'accessory', form: 1.7 },
  tasche: { name: 'Tasche', role: 'accessory', form: 1.7 },
  accessoire: { name: 'Anderes Accessoire', role: 'accessory', form: 1.7 },
};
export const ROLES = { top: 'Oberteile', bottom: 'Unterteile', onepiece: 'Kleider', shoes: 'Schuhe', layer: 'Jacken', accessory: 'Accessoires' };
export const typesFor = profile => Object.entries(TYPES).filter(([, t]) => !t.only || t.only === profile).map(([id, t]) => ({ id, ...t }));
export const roleOf = item => TYPES[item.type]?.role;
export function currentSeason(d = new Date()) { const m = d.getMonth(); return m >= 5 && m <= 7 ? 'Sommer' : m >= 10 || m <= 1 ? 'Winter' : 'Übergangszeit'; }
