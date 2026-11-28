// Uitslag: toets (cijfer + foutenlijst) of oefenronde (sterren). Kaart ernaast voor de foutenlijst.
import { el, maakKop, maakSter, maakCode, maakKaartKnoppen, cijferTekst } from '../ui.js';

const NIVEAU = { slepen: 1, aanwijzen: 2, typen: 3 };
let kaart = null;
let timers = [];
let gesloten = true;

const stil = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const wacht = (ms) => new Promise((ok) => { timers.push(setTimeout(ok, ms)); });

// Sterren: 60% = 1, 80% = 2, 100% = 3; alleen als alle groepen van het Cito-blok in de ronde zaten.
function berekenSterren(eerste, totaal, alleCito) {
  if (!alleCito || !totaal) return 0;
  const score = eerste / totaal;
  if (score >= 1) return 3;
  if (score >= 0.8) return 2;
  if (score >= 0.6) return 1;
  return 0;
}

function alleCitoGroepen(opdracht, itemIds) {
  const citoGroepen = opdracht.groepen.filter((g) => g.blok === 'cito').map((g) => g.id);
  const aanwezig = new Set(opdracht.items.filter((i) => itemIds.includes(i.id)).map((i) => i.groep));
  return citoGroepen.length > 0 && citoGroepen.every((g) => aanwezig.has(g));
}

// Nep-resultaat voor #/uitslag/test
function testGegevens(params) {
  const { opdracht } = params;
  const citoItems = opdracht.items.filter((i) => {
    const g = opdracht.groepen.find((x) => x.id === i.groep);
    return g && g.blok === 'cito';
  });
  const itemIds = citoItems.map((i) => i.id);
  const variant = params.variant || 'toets';
  const aantalFout = variant === 'toets' ? 8 : variant === 'laag' ? 25 : 6;
  const fouten = citoItems.slice(0, aantalFout).map((i, n) => ({ id: i.id, gegeven: n % 3 === 0 ? i.naam.toLowerCase().replace(/ë/g, 'e') : n % 3 === 1 ? '' : 'Weet ik niet' }));
  const totaal = itemIds.length;
  const goed = totaal - aantalFout;
  const cijfer = Math.round((1 + 9 * goed / totaal) * 10) / 10;
  const modus = variant === 'oefen' ? 'oefen' : 'toets';
  const vorm = 'typen';
  return {
    opdrachtId: params.opdrachtId, opdracht, svgTekst: params.svgTekst, modus, vorm,
    niveau: modus === 'oefen' ? 3 : null, itemIds, test: true, variant,
    resultaat: { goed, totaal, cijfer, eersteKeerGoed: goed - 2, sterren: 0, fouten },
  };
}

export async function open(container, params, app) {
  gesloten = false;
  timers = [];
  kaart = null;
  if (params.test && !params.resultaat) params = testGegevens(params);
  const { opdracht, opdrachtId, svgTekst, modus, vorm, itemIds, resultaat } = params;
  const niveau = params.niveau || NIVEAU[vorm] || null;
  const isToets = modus === 'toets';
  const items = opdracht.items;
  const itemMap = new Map(items.map((i) => [i.id, i]));

  maakKop(container, isToets ? 'Uitslag toets' : 'Uitslag oefenen', {
    terug: () => app.ga('kiezen', { opdrachtId, opdracht, svgTekst }),
  });

  // Testbalk, alleen zichtbaar op #/uitslag/test
  if (params.test) {
    const balk = el('div', 'testbalk');
    balk.append(el('span', '', 'Testuitslag (niets wordt bewaard):'));
    [['toets', 'Toets 8,2'], ['laag', 'Toets laag cijfer'], ['oefen', 'Oefenronde']].forEach(([variant, tekst]) => {
      const b = el('button', 'knop-klein', tekst);
      b.type = 'button';
      b.addEventListener('click', () => app.ga('uitslag', { test: true, opdrachtId, opdracht, svgTekst, variant }));
      balk.append(b);
    });
    container.append(balk);
  }

  const layout = el('div', 'uitslag-layout');
  const kaartVak = el('section', 'uitslag-kaart');
  const paneel = el('section', 'uitslag-paneel');
  layout.append(kaartVak, paneel);
  container.append(layout);

  // ----- bewaren (eenmalig; niet bij de testuitslag) -----
  const alleCito = alleCitoGroepen(opdracht, itemIds);
  const sterren = isToets ? 0 : berekenSterren(resultaat.eersteKeerGoed, resultaat.totaal, alleCito);
  if (!params.test) {
    try {
      if (isToets) {
        app.opslag.bewaarToets(opdrachtId, {
          datum: new Date().toISOString().slice(0, 19), vorm, cijfer: resultaat.cijfer,
          goed: resultaat.goed, totaal: resultaat.totaal,
          fouten: resultaat.fouten.map((f) => ({ id: f.id, gegeven: f.gegeven })),
        });
      } else if (niveau) {
        app.opslag.bewaarSterren(opdrachtId, niveau, sterren);
      }
    } catch (e) { console.error(e); }
  }

  // ----- bovenste deel van het paneel -----
  const boven = el('div', 'uitslag-boven');
  paneel.append(boven);
  let cijferEl = null;
  let sterrenRij = null;
  const effecten = app.effecten;
  const echt = !effecten.__nep;

  if (isToets) {
    cijferEl = el('div', 'uitslag-cijfer', cijferTekst(1));
    boven.append(cijferEl, el('p', 'uitslag-goed', `${fmt(resultaat.goed)} van ${resultaat.totaal} goed`));
  } else {
    boven.append(el('p', 'uitslag-goed uitslag-groot', 'Klaar!'));
    boven.append(el('p', 'uitslag-goed', `In één keer goed: ${resultaat.eersteKeerGoed} van ${resultaat.totaal}`));
    sterrenRij = el('div', 'uitslag-sterren');
    const lege = [];
    for (let i = 0; i < 3; i++) { const s = maakSter(false); sterrenRij.append(s); lege.push(s); }
    boven.append(sterrenRij);
    boven.append(el('p', 'uitslag-uitleg', !alleCito
      ? 'Sterren verdien je met alle Cito-groepen.'
      : sterren === 3 ? 'Alles in één keer goed!' : sterren === 0 ? 'Oefen de fouten nog even, dan lukt het!' : ''));
  }
  if (!isToets && params.nieuwRecord > 0) boven.append(el('p', 'uitslag-record', `\uD83D\uDD25 Nieuw record: ${params.nieuwRecord}!`));
  const boodschap = el('p', 'uitslag-boodschap');
  boven.append(boodschap);

  // ----- foutenlijst -----
  const fouten = resultaat.fouten || [];
  const lijstTitel = el('h2', 'fouten-kop', fouten.length ? `Foutenlijst (${fouten.length})` : 'Geen fouten!');
  paneel.append(lijstTitel);
  const lijst = el('ul', 'fouten scroll');
  const regels = [];
  for (const f of fouten) {
    const item = itemMap.get(f.id);
    if (!item) continue;
    const li = el('li', '');
    const knop = el('button', 'fout-regel');
    knop.type = 'button';
    knop.append(maakCode(item, opdracht, 'fout-code'), el('span', 'fout-naam', item.naam));
    const gegeven = itemMap.has(f.gegeven) ? itemMap.get(f.gegeven).naam : f.gegeven;
    const g = el('span', 'fout-gegeven');
    if (gegeven) { g.append('Jij: '); g.append(el('s', '', gegeven)); } else g.textContent = 'Jij: (niets)';
    knop.append(g);
    knop.addEventListener('click', () => {
      regels.forEach((r) => r.classList.remove('is-gekozen'));
      knop.classList.add('is-gekozen');
      toonOpKaart(f.id, item.naam);
    });
    li.append(knop);
    lijst.append(li);
    regels.push(knop);
  }
  paneel.append(lijst);

  // ----- knoppen -----
  const rij = el('div', 'uitslag-knoppen');
  const knop = (tekst, klasse, actie) => {
    const b = el('button', 'knop ' + klasse, tekst);
    b.type = 'button';
    b.addEventListener('click', actie);
    rij.append(b);
  };
  const basis = { opdrachtId, opdracht, svgTekst };
  if (fouten.length) {
    knop('Alleen de fouten oefenen', 'knop-hoofd', () => app.ga(vorm, {
      ...basis, itemIds: fouten.map((f) => f.id), modus: 'oefen', vorm, niveau: NIVEAU[vorm] || null,
    }));
  }
  knop('Opnieuw', fouten.length ? '' : 'knop-hoofd', () => app.ga(vorm, { ...basis, itemIds, modus, vorm, niveau: isToets ? null : niveau }));
  knop('Naar start', 'knop-licht', () => app.ga('start'));
  paneel.append(rij);

  // ----- kaart (als de kaartmodule bestaat) -----
  try {
    const mod = await import('../kaart.js');
    if (gesloten) return;
    kaart = mod.maakKaart(kaartVak, svgTekst, { opdracht });
    kaartVak.classList.add('kaart-vak');
    maakKaartKnoppen(kaartVak, kaart);
  } catch (e) {
    console.warn('Kaart niet beschikbaar bij de uitslag:', e.message);
    kaartVak.hidden = true;
    layout.classList.add('zonder-kaart');
  }
  function toonOpKaart(id, naam) {
    if (!kaart) return;
    try {
      kaart.wisMarkering();
      kaart.wisNamen();
      kaart.zetNaam(id, naam);
      kaart.markeer(id, 'focus');
      kaart.toon(id);
    } catch (e) { console.error(e); }
  }

  // ----- feestje -----
  await wacht(250);
  if (gesloten) return;
  const geluid = app.geluid;
  const doe = (f) => { try { return f(); } catch (e) { console.error(e); } };

  if (isToets) {
    const cijfer = resultaat.cijfer;
    if (echt && !stil()) await doe(() => effecten.telOp(cijferEl, cijfer, 1500));
    if (gesloten) return;
    cijferEl.textContent = cijferTekst(cijfer);
    cijferEl.classList.add(cijfer >= 5.5 ? 'is-voldoende' : 'is-onvoldoende');
    doe(() => geluid.jingle());
    if (cijfer >= 5.5) {
      if (!stil()) doe(() => effecten.confetti());
    } else {
      boodschap.textContent = 'Oefen de fouten nog even, dan lukt het!';
    }
  } else {
    doe(() => geluid.jingle());
    const sterEls = sterrenRij.querySelectorAll('svg');
    for (let i = 0; i < sterren; i++) {
      await wacht(stil() ? 0 : 300);
      if (gesloten) return;
      sterEls[i].setAttribute('class', 'ster ster-vol ster-valt');
      doe(() => geluid.ster(i + 1));
    }
    if (sterren >= 1 && !stil()) doe(() => effecten.confetti());
  }
}

function fmt(n) {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

export function sluit() {
  gesloten = true;
  timers.forEach(clearTimeout);
  timers = [];
  if (kaart) { try { kaart.vernietig(); } catch (e) { console.error(e); } kaart = null; }
}
