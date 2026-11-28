// Alles rond localStorage (sleutel topo.v1). Werkt ook zonder opslag: dan alleen in het geheugen.
const SLEUTEL = 'topo.v1';
const MAX_TOETSEN = 20;

let geheugen = null;

function standaard() {
  return { instellingen: { geluid: true, halvePunten: false }, opdrachten: {}, correcties: {} };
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
  geheugen = data;
  return data;
}

function schrijf(data) {
  geheugen = data;
  try { localStorage.setItem(SLEUTEL, JSON.stringify(data)); } catch (e) { /* geen opslag: geen ramp */ }
}

const kopie = (x) => JSON.parse(JSON.stringify(x));

function opdrachtDeel(data, id) {
  const o = data.opdrachten[id] || (data.opdrachten[id] = {});
  o.sterren = Object.assign({ 1: 0, 2: 0, 3: 0 }, o.sterren || {});
  if (!Array.isArray(o.toetsen)) o.toetsen = [];
  if (!('keuze' in o)) o.keuze = null;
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
