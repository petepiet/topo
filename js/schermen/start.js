// Startscherm: per opdracht een kaart met sterren en laatste toets; instellingen.
import { el, maakKop, maakSterren, icoon, zetGeluid, cijferTekst, datumKort } from '../ui.js';
import { laadIndex } from '../opdracht.js';

let gesloten = true;
let opruim = [];

export async function open(container, params, app) {
  gesloten = false;
  opruim = [];
  const { opslag } = app;
  const kop = maakKop(container, 'Topo', {});

  const tandwiel = el('button', 'kop-knop kop-instellingen');
  tandwiel.type = 'button';
  tandwiel.setAttribute('aria-label', 'Instellingen');
  tandwiel.append(icoon('tandwiel'));
  kop.rechts.prepend(tandwiel);

  const inhoud = el('div', 'scroll start-inhoud');
  container.append(inhoud);

  const wie = opslag.actiefProfiel();
  if (wie) {
    const balk = el('div', 'wie-balk');
    const naam = el('span', 'wie-naam', `Hoi ${wie.naam}`);
    const wissel = el('button', 'knop-klein wie-wissel', 'Wissel');
    wissel.type = 'button';
    wissel.addEventListener('click', () => app.ga('profielen'));
    balk.append(el('span', `wie-bol kleur-${wie.kleur}`, wie.naam.charAt(0).toUpperCase()), naam, wissel);
    inhoud.append(balk);
  }

  let index = [];
  try { index = await laadIndex(); }
  catch (e) {
    console.error(e);
    inhoud.append(el('p', 'melding', 'De lijst met opdrachten kon niet worden geladen.'));
  }
  if (gesloten) return;

  // Meerdere topobladen: een kop erboven, en per "sectie" (bijv. Europa, Nederland) een eigen tussenkop.
  // In index.json kan per blad: titel, sectie, nieuw (true = label "Nieuw"), verborgen (true = niet tonen).
  index = index.filter((o) => o && o.id && !o.verborgen);
  if (index.length > 1) {
    inhoud.classList.add('start-breed');
    inhoud.append(el('h2', 'start-kop', 'Kies een topoblad'));
  }
  const metSecties = index.some((o) => o.sectie);
  let raster = null;
  let huidigeSectie = null;
  const nieuwRaster = () => { raster = el('div', 'opdracht-raster'); inhoud.append(raster); };
  if (!metSecties) nieuwRaster();
  if (index.length === 1) raster.classList.add('is-enkel');

  for (const o of index) {
    if (metSecties && (o.sectie || 'Overig') !== huidigeSectie) {
      huidigeSectie = o.sectie || 'Overig';
      inhoud.append(el('h3', 'start-sectie', huidigeSectie));
      nieuwRaster();
    }
    const stand = opslag.opdrachtStand(o.id);
    const kaart = el('button', 'opdracht-kaart');
    kaart.type = 'button';

    const plaatje = document.createElement('img');
    plaatje.className = 'opdracht-voorbeeld';
    plaatje.alt = '';
    plaatje.src = `opdrachten/${o.map || o.id}/kaart.svg`;
    plaatje.addEventListener('error', () => plaatje.classList.add('is-leeg'));

    const tekst = el('div', 'opdracht-tekst');
    const titel = el('h2', 'opdracht-titel', o.titel || o.id);
    if (o.nieuw) titel.append(el('span', 'opdracht-nieuw', 'Nieuw'));
    tekst.append(titel);
    const sterrenBlok = el('div', 'opdracht-sterren');
    [['Slepen', 1], ['Aanwijzen', 2], ['Typen', 3]].forEach(([naam, n]) => {
      const rij = el('div', 'sterrij');
      rij.append(el('span', 'sterrij-naam', `${n} ${naam}`), maakSterren(stand.sterren[n] || 0, 3));
      sterrenBlok.append(rij);
    });
    tekst.append(sterrenBlok);
    if (stand.record > 0) tekst.append(el('p', 'opdracht-record', `\uD83D\uDD25 Record: ${stand.record}`));

    const laatste = stand.toetsen[stand.toetsen.length - 1];
    tekst.append(el('p', 'opdracht-toets', laatste
      ? `Laatste toets: ${cijferTekst(laatste.cijfer)} op ${datumKort(laatste.datum)}`
      : 'Nog geen toets gemaakt'));

    kaart.append(plaatje, tekst);
    kaart.addEventListener('click', () => app.ga('kiezen', { opdrachtId: o.id }));
    raster.append(kaart);
  }

  bouwInstellingen(container, tandwiel, app, index);
}

function bouwInstellingen(container, tandwiel, app, index) {
  const { opslag } = app;
  const achter = el('div', 'schuif-achter');
  const paneel = el('aside', 'schuif-paneel');
  paneel.setAttribute('aria-label', 'Instellingen');
  const kop = el('div', 'schuif-kop');
  kop.append(el('h2', '', 'Instellingen'));
  const sluitKnop = el('button', 'knop knop-licht', 'Klaar');
  sluitKnop.type = 'button';
  kop.append(sluitKnop);
  paneel.append(kop);

  const schakelaar = (tekst, waarde, bijWijziging) => {
    const rij = el('label', 'vink');
    const invoer = document.createElement('input');
    invoer.type = 'checkbox';
    invoer.checked = !!waarde;
    invoer.addEventListener('change', () => bijWijziging(invoer.checked));
    rij.append(invoer, el('span', 'vink-naam', tekst));
    paneel.append(rij);
    return invoer;
  };

  const inst = opslag.instellingen();
  const geluidVeld = schakelaar('Geluid aan', inst.geluid, (v) => zetGeluid(v));
  const syncGeluid = () => {
    if (!geluidVeld.isConnected) { window.removeEventListener('topo-instelling', syncGeluid); return; }
    geluidVeld.checked = !!opslag.instellingen().geluid;
  };
  window.addEventListener('topo-instelling', syncGeluid);
  opruim.push(() => window.removeEventListener('topo-instelling', syncGeluid));

  schakelaar('Half punt voor een kleine tikfout', inst.halvePunten, (v) => opslag.zetInstelling('halvePunten', v));
  paneel.append(el('p', 'uitleg', 'Bij typen: één letter fout of een vergeten trema geeft een half punt.'));

  // Correctiescherm: bij meer dan één blad eerst kiezen welk blad.
  let keuze = null;
  if (index.length > 1) {
    const rij = el('label', 'instelling-keuze');
    rij.append(el('span', '', 'Blad voor correctie'));
    keuze = document.createElement('select');
    for (const o of index) {
      const optie = document.createElement('option');
      optie.value = o.id;
      optie.textContent = o.titel || o.id;
      keuze.append(optie);
    }
    rij.append(keuze);
    paneel.append(rij);
  }
  const correctie = el('button', 'knop-klein', 'Correctiescherm (voor ouders)');
  correctie.type = 'button';
  correctie.addEventListener('click', () => {
    const id = keuze ? keuze.value : ((index[0] && index[0].id) || 'west-europa');
    app.ga('correctie', { opdrachtId: id });
  });
  paneel.append(correctie);

  const open = (aan) => {
    achter.classList.toggle('is-open', aan);
    paneel.classList.toggle('is-open', aan);
    tandwiel.setAttribute('aria-expanded', String(aan));
  };
  tandwiel.addEventListener('click', () => open(!paneel.classList.contains('is-open')));
  sluitKnop.addEventListener('click', () => open(false));
  achter.addEventListener('click', () => open(false));
  container.append(achter, paneel);
}

export function sluit() {
  gesloten = true;
  opruim.forEach((f) => { try { f(); } catch (e) { /* niets */ } });
  opruim = [];
}
