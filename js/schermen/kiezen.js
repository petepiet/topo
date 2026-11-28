// Opdrachtscherm: groepen kiezen, Plus-bolletjes, vier grote knoppen.
import { el, maakKop, maakSterren } from '../ui.js';

const TOETSVORMEN = ['typen', 'aanwijzen', 'slepen'];
const PLUSBLOK = 'plus';

export function open(container, params, app) {
  const { opdracht, opdrachtId, svgTekst } = params;
  const { opslag } = app;
  const stand = opslag.opdrachtStand(opdrachtId);
  maakKop(container, opdracht.titel, { terug: () => app.ga('start') });

  const items = opdracht.items;
  const groepen = opdracht.groepen;
  const isPlusGroep = (g) => g.blok === PLUSBLOK;
  const itemsVan = (g) => items.filter((i) => i.groep === g.id);
  const gewoneGroepen = groepen.filter((g) => !isPlusGroep(g));
  const plusGroepen = groepen.filter(isPlusGroep);
  const blokAan = (g) => {
    const b = opdracht.blokken.find((x) => x.id === g.blok);
    return !b || b.standaardAan !== false;
  };

  // ----- keuze (onthouden per opdracht) -----
  const k = stand.keuze || {};
  const keuze = {
    groepen: Array.isArray(k.groepen)
      ? k.groepen.filter((id) => gewoneGroepen.some((g) => g.id === id))
      : gewoneGroepen.filter(blokAan).map((g) => g.id),
    plus: Array.isArray(k.plus) ? k.plus.filter((id) => items.some((i) => i.id === id)) : [],
    toetsvorm: TOETSVORMEN.includes(k.toetsvorm) ? k.toetsvorm : 'typen',
  };

  const gekozenIds = () => items.filter((i) => {
    const g = groepen.find((x) => x.id === i.groep);
    if (!g) return false;
    return isPlusGroep(g) ? keuze.plus.includes(i.id) : keuze.groepen.includes(g.id);
  }).map((i) => i.id);

  // ----- indeling -----
  const layout = el('div', 'kiezen-layout');
  const links = el('section', 'kiezen-groepen scroll');
  const rechts = el('section', 'kiezen-acties');
  layout.append(links, rechts);
  container.append(layout);

  const verversers = [];
  const ververs = () => {
    verversers.forEach((f) => f());
    bewaar();
  };
  const bewaar = () => opslag.bewaarKeuze(opdrachtId, keuze);

  const maakVink = (tekst, aantalTekst, klasse) => {
    const rij = el('label', 'vink' + (klasse ? ' ' + klasse : ''));
    const invoer = document.createElement('input');
    invoer.type = 'checkbox';
    const naam = el('span', 'vink-naam', tekst);
    const aantal = el('span', 'vink-aantal', aantalTekst);
    rij.append(invoer, naam, aantal);
    return { rij, invoer, aantal };
  };

  // Snelkeuzes
  const snel = el('div', 'snelkeuze');
  const knopAlleCito = el('button', 'knop-klein', 'Alles Cito');
  const knopAlles = el('button', 'knop-klein', 'Alles');
  knopAlleCito.type = knopAlles.type = 'button';
  knopAlleCito.addEventListener('click', () => {
    keuze.groepen = gewoneGroepen.map((g) => g.id);
    keuze.plus = [];
    ververs();
  });
  knopAlles.addEventListener('click', () => {
    keuze.groepen = gewoneGroepen.map((g) => g.id);
    keuze.plus = items.filter((i) => plusGroepen.some((g) => g.id === i.groep)).map((i) => i.id);
    ververs();
  });
  snel.append(knopAlleCito, knopAlles);
  links.append(snel);

  // Blokken met groepen
  for (const blok of opdracht.blokken) {
    const blokGroepen = groepen.filter((g) => g.blok === blok.id);
    if (!blokGroepen.length) continue;
    const sectie = el('div', 'blok');
    sectie.append(el('h2', 'blok-kop', blok.naam));

    for (const g of blokGroepen) {
      const lijst = itemsVan(g);
      if (!isPlusGroep(g)) {
        const v = maakVink(g.naam, String(lijst.length));
        v.invoer.addEventListener('change', () => {
          const aan = new Set(keuze.groepen);
          if (v.invoer.checked) aan.add(g.id); else aan.delete(g.id);
          keuze.groepen = gewoneGroepen.filter((x) => aan.has(x.id)).map((x) => x.id);
          ververs();
        });
        verversers.push(() => { v.invoer.checked = keuze.groepen.includes(g.id); });
        sectie.append(v.rij);
        continue;
      }

      // Plus-groep: vinkvak (alles aan/uit), uitklapper en per item een bolletje
      const kop = el('div', 'plus-kop');
      const v = maakVink(g.naam, '', 'vink-plus');
      const open = el('button', 'uitklap');
      open.type = 'button';
      open.setAttribute('aria-label', `${g.naam} uitklappen`);
      open.setAttribute('aria-expanded', 'false');
      open.append(el('span', 'uitklap-pijl'));
      kop.append(v.rij, open);
      const bollen = el('div', 'bollen');
      bollen.hidden = true;
      const zetOpen = (aan) => {
        bollen.hidden = !aan;
        open.setAttribute('aria-expanded', String(aan));
        kop.classList.toggle('is-open', aan);
      };
      open.addEventListener('click', () => zetOpen(bollen.hidden));
      zetOpen(lijst.some((i) => keuze.plus.includes(i.id)));

      const bolInvoer = [];
      for (const item of lijst) {
        const rij = el('label', 'bol');
        const invoer = document.createElement('input');
        invoer.type = 'checkbox';
        invoer.addEventListener('change', () => {
          const aan = new Set(keuze.plus);
          if (invoer.checked) aan.add(item.id); else aan.delete(item.id);
          keuze.plus = items.filter((i) => aan.has(i.id)).map((i) => i.id);
          ververs();
        });
        const code = el('span', 'bol-code', item.code);
        rij.append(invoer, el('span', 'bol-rond'), code, el('span', 'bol-naam', item.naam));
        bollen.append(rij);
        bolInvoer.push([item, invoer]);
      }
      v.invoer.addEventListener('change', () => {
        const ids = new Set(keuze.plus);
        lijst.forEach((i) => { if (v.invoer.checked) ids.add(i.id); else ids.delete(i.id); });
        keuze.plus = items.filter((i) => ids.has(i.id)).map((i) => i.id);
        if (v.invoer.checked) zetOpen(true);
        ververs();
      });
      verversers.push(() => {
        const aan = lijst.filter((i) => keuze.plus.includes(i.id)).length;
        v.invoer.checked = aan === lijst.length && aan > 0;
        v.invoer.indeterminate = aan > 0 && aan < lijst.length;
        v.aantal.textContent = aan > 0 ? `${aan} van ${lijst.length}` : String(lijst.length);
        bolInvoer.forEach(([item, invoer]) => { invoer.checked = keuze.plus.includes(item.id); });
      });
      sectie.append(kop, bollen);
    }
    links.append(sectie);
  }

  // ----- knoppen rechts -----
  const knoppen = [];
  const niveauKnop = (niveau, vorm, tekst) => {
    const b = el('button', 'grote-knop');
    b.type = 'button';
    b.append(el('span', 'grote-knop-tekst', tekst), maakSterren(stand.sterren[niveau] || 0, 3, 'sterren-op-knop'));
    b.addEventListener('click', () => starten('oefen', vorm, niveau));
    rechts.append(b);
    knoppen.push(b);
  };
  niveauKnop(1, 'slepen', 'Niveau 1 – Slepen');
  niveauKnop(2, 'aanwijzen', 'Niveau 2 – Aanwijzen');
  niveauKnop(3, 'typen', 'Niveau 3 – Typen');

  const toetsBlok = el('div', 'toets-blok');
  const toetsKnop = el('button', 'grote-knop grote-knop-toets');
  toetsKnop.type = 'button';
  toetsKnop.append(el('span', 'grote-knop-tekst', 'Toets'));
  toetsKnop.addEventListener('click', () => starten('toets', keuze.toetsvorm, null));
  knoppen.push(toetsKnop);
  const rondjes = el('div', 'toets-vormen');
  rondjes.setAttribute('role', 'radiogroup');
  rondjes.setAttribute('aria-label', 'Vorm van de toets');
  const radioNaam = 'toetsvorm-' + opdrachtId;
  const radios = TOETSVORMEN.map((vorm) => {
    const rij = el('label', 'rondje');
    const invoer = document.createElement('input');
    invoer.type = 'radio';
    invoer.name = radioNaam;
    invoer.value = vorm;
    invoer.addEventListener('change', () => { if (invoer.checked) { keuze.toetsvorm = vorm; bewaar(); } });
    rij.append(invoer, el('span', 'rondje-bol'), el('span', 'rondje-naam', vorm));
    rondjes.append(rij);
    return invoer;
  });
  verversers.push(() => radios.forEach((r) => { r.checked = r.value === keuze.toetsvorm; }));
  toetsBlok.append(toetsKnop, rondjes);
  rechts.append(toetsBlok);

  const teller = el('p', 'oefen-teller');
  rechts.prepend(teller);

  verversers.push(() => {
    const n = gekozenIds().length;
    teller.textContent = n === 0 ? 'Vink eerst iets aan om te oefenen' : `Je oefent ${n} ${n === 1 ? 'item' : 'items'}`;
    knoppen.forEach((b) => { b.disabled = n === 0; b.classList.toggle('is-grijs', n === 0); });
  });

  function starten(modus, vorm, niveau) {
    const itemIds = gekozenIds();
    if (!itemIds.length) return;
    app.ga(vorm, { opdrachtId, opdracht, svgTekst, itemIds, modus, vorm, niveau });
  }

  ververs();
}

export function sluit() { /* niets op te ruimen */ }
