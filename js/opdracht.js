// Opdracht en kaart laden; lokale correcties (uit het correctiescherm) erover heen leggen.
import * as opslag from './opslag.js';

const ruw = new Map();   // id -> { opdracht, svgTekst } zoals van de server

async function haalJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

export function laadIndex() {
  return haalJson('opdrachten/index.json');
}

async function laadRuw(id) {
  if (ruw.has(id)) return ruw.get(id);
  const opdracht = await haalJson(`opdrachten/${id}/opdracht.json`);
  const r = await fetch(`opdrachten/${id}/${opdracht.kaart || 'kaart.svg'}`);
  if (!r.ok) throw new Error(`kaart van ${id}: ${r.status}`);
  const svgTekst = await r.text();
  const res = { opdracht, svgTekst };
  ruw.set(id, res);
  return res;
}

// -> Promise<{ opdracht, svgTekst }> met lokale correcties toegepast
export async function laadOpdracht(id) {
  const corr = opslag.correcties(id);
  const heleCorrectie = corr && corr.opdracht && corr.svg;
  const basis = heleCorrectie ? null : await laadRuw(id);
  const opdracht = (corr && corr.opdracht) || basis.opdracht;
  const svgTekst = (corr && corr.svg) || basis.svgTekst;
  // diepe kopie, zodat schermen niets in de cache kapotmaken
  return { opdracht: JSON.parse(JSON.stringify(opdracht)), svgTekst };
}
