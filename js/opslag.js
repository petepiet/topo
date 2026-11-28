// Alles rond localStorage (sleutel topo.v1). Werkt ook zonder opslag: dan alleen in het geheugen.
// Profielen: sterren, toetsen en keuzes staan per profiel (data.profielen[].opdrachten).
// Instellingen en correcties van de kaart blijven gedeeld voor het apparaat.
// Zonder actief profiel (oude gegevens, nog geen profiel gemaakt) geldt data.opdrachten.
const SLEUTEL = 'topo.v1';
const MAX_TOETSEN = 20;
export const MAX_NAAM = 20;
export const AANTAL_KLEUREN = 6;

let geheugen = null;

function standaard() {
  return { instellingen: { geluid: true, halvePunten: false }, opdrachten: {}, correcties: {}, profielen: [], actief: null };
}

function lees() {
  let data = null;
  try {
    const tekst = localStorage.getItem(SLEUTEL);
    if (tekst) data = JSON.parse(tekst);
  } catch (e) { data = null; }
  if (!data || typeof data !== 'object') data = geheugen || standaard();
  const basis = standaard();
  data.instellingen = Object.assign(basis.instellingen, data.instellingen || {});
  data.opdrachten = data.opdrachten || {};
  data.correcties = data.correcties || {};
  if (!Array.isArray(data.profielen)) data.profielen = [];
  if (!data.profielen.some((p) => p.id === data.actief)) data.actief = null;
  geheugen = data;
  return data;
}

function schrijf(data) {
  geheugen = data;
  try { localStorage.setItem(SLEUTEL, JSON.stringify(data)); } catch (e) { /* geen opslag: geen ramp */ }
}

const kopie = (x) => JSON.parse(JSON.stringify(x));

// Vergeet het geheugen (voor tests die de nep-localStorage vervangen).
export function herlaad() { geheugen = null; }

function opdrachtenVan(data) {
  const p = data.profielen.find((x) => x.id === data.actief);
  if (!p) return data.opdrachten;
  return p.opdrachten || (p.opdrachten = {});
}

function opdrachtDeel(data, id) {
  const lijst = opdrachtenVan(data);
  const o = lijst[id] || (lijst[id] = {});
  o.sterren = Object.assign({ 1: 0, 2: 0, 3: 0 }, o.sterren || {});
  if (!Array.isArray(o.toetsen)) o.toetsen = [];
  if (!('keuze' in o)) o.keuze = null;
  if (typeof o.record !== 'number') o.record = 0;
  return o;
}

export function instellingen() {
  return kopie(lees().instellingen);
}

export function zetInstelling(sleutel, waarde) {
  const data = lees();
  data.instellingen[sleutel] = waarde;
  schrijf(data);
}

export function opdrachtStand(id) {
  const data = lees();
  return kopie(opdrachtDeel(data, id));
}

export function bewaarKeuze(id, keuze) {
  const data = lees();
  opdrachtDeel(data, id).keuze = kopie(keuze);
  schrijf(data);
}

export function bewaarSterren(id, niveau, sterren) {
  const data = lees();
  const o = opdrachtDeel(data, id);
  if (sterren > (o.sterren[niveau] || 0)) o.sterren[niveau] = sterren;
  schrijf(data);
}

// Hoogste reeks per opdracht (per profiel). Bewaart alleen als n hoger is.
export function record(id) {
  return opdrachtDeel(lees(), id).record || 0;
}

export function bewaarRecord(id, n) {
  const data = lees();
  const o = opdrachtDeel(data, id);
  if (!(n > (o.record || 0))) return false;
  o.record = n;
  schrijf(data);
  return true;
}

export function bewaarToets(id, toets) {
  const data = lees();
  const o = opdrachtDeel(data, id);
  o.toetsen.push(kopie(toets));
  if (o.toetsen.length > MAX_TOETSEN) o.toetsen = o.toetsen.slice(-MAX_TOETSEN);
  schrijf(data);
}

export function correcties(id) {
  const c = lees().correcties[id];
  return c ? kopie(c) : null;
}

export function bewaarCorrecties(id, { opdracht, svg }) {
  const data = lees();
  data.correcties[id] = { opdracht, svg };
  schrijf(data);
}

export function wisCorrecties(id) {
  const data = lees();
  delete data.correcties[id];
  schrijf(data);
}

// ---------- profielen ----------

export function schoonNaam(naam) {
  return String(naam == null ? '' : naam).replace(/\s+/g, ' ').trim().slice(0, MAX_NAAM).trim();
}

const zelfde = (a, b) => a.toLowerCase() === b.toLowerCase();
const publiek = (p) => ({ id: p.id, naam: p.naam, kleur: p.kleur });

export function profielen() {
  return lees().profielen.map(publiek);
}

export function actiefProfiel() {
  const data = lees();
  const p = data.profielen.find((x) => x.id === data.actief);
  return p ? publiek(p) : null;
}

export function zetActiefProfiel(id) {
  const data = lees();
  data.actief = data.profielen.some((p) => p.id === id) ? id : null;
  schrijf(data);
  return data.actief;
}

function nieuwId(data) {
  let id;
  do { id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  while (data.profielen.some((p) => p.id === id));
  return id;
}

// Maakt een profiel. Geeft het profiel terug, of null bij lege of dubbele naam.
// Het eerste profiel krijgt de voortgang van vóór de profielen.
function voegToe(data, naam) {
  const n = schoonNaam(naam);
  if (!n || data.profielen.some((p) => zelfde(p.naam, n))) return null;
  const p = { id: nieuwId(data), naam: n, kleur: data.profielen.length % AANTAL_KLEUREN, opdrachten: {} };
  if (data.profielen.length === 0 && Object.keys(data.opdrachten).length) {
    p.opdrachten = data.opdrachten;
    data.opdrachten = {};
  }
  data.profielen.push(p);
  return p;
}

export function maakProfiel(naam, { actief = false } = {}) {
  const data = lees();
  const p = voegToe(data, naam);
  if (p && actief) data.actief = p.id;
  schrijf(data);
  return p ? publiek(p) : null;
}

// Voor de instel-link: maakt alleen de namen die nog niet bestaan. Geeft de nieuwe profielen terug.
export function maakProfielen(namen) {
  const data = lees();
  const nieuw = [];
  for (const naam of namen) {
    const p = voegToe(data, naam);
    if (p) nieuw.push(publiek(p));
  }
  schrijf(data);
  return nieuw;
}

// Geeft true als het gelukt is (niet leeg, niet gelijk aan een ander profiel).
export function hernoemProfiel(id, naam) {
  const data = lees();
  const p = data.profielen.find((x) => x.id === id);
  const n = schoonNaam(naam);
  if (!p || !n || data.profielen.some((x) => x.id !== id && zelfde(x.naam, n))) return false;
  p.naam = n;
  schrijf(data);
  return true;
}

export function verwijderProfiel(id) {
  const data = lees();
  const voor = data.profielen.length;
  data.profielen = data.profielen.filter((p) => p.id !== id);
  if (data.actief === id) data.actief = null;
  schrijf(data);
  return data.profielen.length < voor;
}
