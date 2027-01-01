// Datenbank bewährter Farbpaare. klassiker: zeitlos sicher. gut: harmoniert. meiden: beißt sich oder wirkt zufällig.
// Jedes Paar gilt in beide Richtungen und muss nur einmal stehen. Erweitern: einfach Farb-IDs ergänzen.
const DB = {
  schwarz: { klassiker: 'weiss grau hellgrau camel rot beige creme', gut: 'anthrazit rosa bordeaux pink senf kobalt jeansblau salbei dunkelgruen flieder altrosa taupe petrol gelb cognac lila orange tuerkis khaki', meiden: 'dunkelbraun aubergine' },
  anthrazit: { klassiker: 'weiss hellblau bordeaux hellgrau rosa', gut: 'creme senf petrol altrosa flieder camel cognac jeansblau rot beige salbei mint blau gelb dunkelgruen', meiden: 'dunkelbraun braun' },
  grau: { klassiker: 'weiss navy schwarz rosa hellblau', gut: 'bordeaux petrol gelb senf flieder altrosa jeansblau blau dunkelgruen rot lila mint creme cognac koralle pink tuerkis aubergine', meiden: 'khaki' },
  hellgrau: { klassiker: 'weiss navy jeansblau', gut: 'rosa blau bordeaux hellblau camel petrol flieder mint dunkelgruen rot kobalt cognac gelb lila aubergine koralle braun altrosa' },
  weiss: { klassiker: 'navy jeansblau beige hellblau rot camel khaki oliv blau', gut: 'creme cognac braun dunkelbraun taupe kobalt petrol tuerkis mint gruen dunkelgruen salbei hellgelb gelb senf orange rost koralle bordeaux altrosa rosa pink flieder lila aubergine aprikose hellgruen' },
  creme: { klassiker: 'camel braun navy cognac oliv dunkelbraun', gut: 'beige taupe jeansblau hellblau bordeaux rost dunkelgruen salbei altrosa rosa petrol senf khaki aubergine aprikose flieder blau koralle' },
  beige: { klassiker: 'navy weiss hellblau braun jeansblau', gut: 'oliv bordeaux dunkelgruen cognac rost petrol camel dunkelbraun altrosa rosa salbei taupe blau rot senf koralle aubergine kobalt flieder mint', meiden: 'hellgelb' },
  taupe: { klassiker: 'weiss creme', gut: 'navy hellblau rosa altrosa bordeaux jeansblau dunkelgruen salbei petrol aubergine flieder dunkelbraun hellgrau cognac', meiden: 'hellgruen orange' },
  camel: { klassiker: 'navy jeansblau', gut: 'hellblau bordeaux dunkelgruen oliv petrol braun dunkelbraun rot rosa blau rost taupe aubergine salbei flieder altrosa kobalt', meiden: 'hellgruen gelb' },
  cognac: { klassiker: 'navy jeansblau hellblau', gut: 'dunkelgruen oliv petrol khaki bordeaux senf salbei blau dunkelbraun rosa mint tuerkis', meiden: 'hellgruen' },
  braun: { klassiker: 'hellblau', gut: 'jeansblau navy oliv senf rost khaki camel orange tuerkis petrol rosa altrosa salbei mint dunkelgruen aprikose koralle taupe hellgelb', meiden: 'kobalt' },
  dunkelbraun: { gut: 'hellblau camel rosa senf rost oliv khaki orange jeansblau tuerkis mint altrosa salbei aprikose petrol koralle hellgelb blau', meiden: 'kobalt lila aubergine' },
  navy: { klassiker: 'hellblau rot bordeaux rosa', gut: 'jeansblau senf gelb khaki oliv salbei orange koralle rost altrosa gruen mint flieder aprikose pink hellgelb blau tuerkis dunkelgruen taupe', meiden: 'dunkelbraun aubergine' },
  jeansblau: { klassiker: 'hellblau bordeaux rot rosa', gut: 'navy senf gelb oliv khaki dunkelgruen gruen salbei rost orange koralle altrosa pink flieder mint aprikose petrol hellgelb aubergine lila blau' },
  hellblau: { gut: 'bordeaux rosa rost senf koralle khaki oliv petrol altrosa hellgelb aprikose blau dunkelgruen flieder rot orange gelb aubergine kobalt pink' },
  blau: { gut: 'orange senf gelb rosa rot rost khaki bordeaux koralle aprikose altrosa', meiden: 'lila petrol gruen' },
  kobalt: { gut: 'orange gelb pink rot koralle rosa', meiden: 'petrol gruen lila bordeaux oliv khaki tuerkis' },
  petrol: { gut: 'rost senf koralle altrosa rosa aprikose bordeaux orange salbei mint khaki', meiden: 'hellgruen rot kobalt' },
  tuerkis: { gut: 'koralle orange rosa aprikose gelb pink petrol', meiden: 'oliv khaki bordeaux gruen rot senf' },
  mint: { gut: 'rosa koralle petrol aprikose altrosa flieder dunkelgruen', meiden: 'rot senf oliv' },
  gruen: { gut: 'rosa senf khaki beige camel hellgelb cognac rost', meiden: 'rot pink orange lila koralle hellgruen' },
  dunkelgruen: { klassiker: 'creme beige camel', gut: 'rosa senf rost bordeaux altrosa khaki flieder salbei aprikose hellgelb', meiden: 'rot pink' },
  hellgruen: { gut: 'weiss navy jeansblau grau', meiden: 'rot pink bordeaux rosa orange oliv lila senf' },
  salbei: { gut: 'altrosa rosa rost bordeaux aprikose senf khaki oliv aubergine flieder koralle', meiden: 'hellgruen rot' },
  oliv: { klassiker: 'schwarz', gut: 'rost senf bordeaux orange altrosa rosa khaki aprikose aubergine koralle', meiden: 'pink kobalt lila gruen' },
  khaki: { gut: 'bordeaux rost dunkelbraun aubergine orange koralle rot altrosa', meiden: 'pink lila hellgruen flieder' },
  hellgelb: { gut: 'grau flieder rosa hellgrau salbei aprikose', meiden: 'rot pink senf' },
  gelb: { gut: 'lila petrol', meiden: 'rot rosa orange bordeaux hellgruen pink altrosa' },
  senf: { gut: 'bordeaux aubergine rost lila altrosa', meiden: 'pink rot rosa' },
  aprikose: { gut: 'rost koralle bordeaux altrosa' },
  orange: { gut: 'rosa pink', meiden: 'rot bordeaux lila flieder altrosa' },
  rost: { gut: 'bordeaux rosa altrosa aubergine', meiden: 'pink lila rot flieder' },
  koralle: { gut: 'rosa', meiden: 'rot bordeaux pink' },
  rot: { gut: 'rosa pink bordeaux', meiden: 'altrosa lila flieder aubergine' },
  bordeaux: { klassiker: 'rosa', gut: 'altrosa flieder', meiden: 'pink lila' },
  altrosa: { gut: 'rosa aubergine flieder', meiden: 'pink' },
  rosa: { gut: 'lila aubergine flieder pink' },
  pink: { gut: 'flieder lila' },
  flieder: { gut: 'lila aubergine' },
  lila: { gut: 'aubergine' },
};
const LEVEL = new Map(), key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
for (const lvl of ['gut', 'klassiker', 'meiden']) for (const a in DB) for (const b of (DB[a][lvl] || '').split(' ')) if (b && b !== a) LEVEL.set(key(a, b), lvl);
export const pairLevel = (a, b) => LEVEL.get(key(a, b));
export const partners = (id, lvl) => [...LEVEL].filter(([k, l]) => l === lvl && k.split('|').includes(id)).map(([k]) => k.split('|').find(x => x !== id) || id);
export const pairCount = LEVEL.size;
