// Kleine bouwstenen: kop (blauwe balk), voortgangsbalk, reeksteller, kaartknoppen, sterren.
import * as opslag from './opslag.js';

let appRef = null;
export function koppel(app) { appRef = app; }

const NS = 'http://www.w3.org/2000/svg';

export function el(tag, klasse, tekst) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (tekst != null) e.textContent = tekst;
  return e;
}

const ICONEN = {
  terug: '<path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  geluidAan: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9c1.4 1.6 1.4 4.4 0 6M18 6.5c2.8 3 2.8 8 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  geluidUit: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  tandwiel: '<circle cx="12" cy="12" r="6.2" fill="none" stroke="currentColor" stroke-width="3"/><g stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M5.4 18.6l1.7-1.7M16.9 7.1l1.7-1.7"/></g><circle cx="12" cy="12" r="2" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  min: '<path d="M5 12h14" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  passend: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
};

export function icoon(naam, klasse) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('class', 'icoon' + (klasse ? ' ' + klasse : ''));
  s.innerHTML = ICONEN[naam] || '';
  return s;
}

// Geluid aan/uit: bewaren, de geluidsmodule bijwerken en andere knoppen laten meeveranderen.
export function zetGeluid(aan) {
  opslag.zetInstelling('geluid', !!aan);
  try { appRef && appRef.geluid && appRef.geluid.zetAan && appRef.geluid.zetAan(!!aan); } catch (e) { console.error(e); }
  window.dispatchEvent(new CustomEvent('topo-instelling'));
}

// Blauwe balk. terug: functie, hash-tekst, true (= history.back) of niets (geen knop).
export function maakKop(container, titel, { terug } = {}) {
  const kop = el('header', 'kop');
  let terugKnop = null;
  if (terug) {
    terugKnop = el('button', 'kop-knop kop-terug');
    terugKnop.type = 'button';
    terugKnop.setAttribute('aria-label', 'Terug');
    terugKnop.append(icoon('terug'));
    terugKnop.addEventListener('click', () => {
      if (typeof terug === 'function') terug();
      else if (typeof terug === 'string') location.hash = terug;
      else history.back();
    });
    kop.append(terugKnop);
  }
  const titelEl = el('h1', 'kop-titel', titel);
  const rechts = el('div', 'kop-rechts');
  const geluidKnop = el('button', 'kop-knop kop-geluid');
  geluidKnop.type = 'button';
  const toonGeluid = () => {
    const aan = opslag.instellingen().geluid;
    geluidKnop.replaceChildren(icoon(aan ? 'geluidAan' : 'geluidUit'));
    geluidKnop.setAttribute('aria-label', aan ? 'Geluid uitzetten' : 'Geluid aanzetten');
    geluidKnop.setAttribute('aria-pressed', String(aan));
  };
  toonGeluid();
  geluidKnop.addEventListener('click', () => zetGeluid(!opslag.instellingen().geluid));
  const bijwerken = () => {
    if (!kop.isConnected) { window.removeEventListener('topo-instelling', bijwerken); return; }
    toonGeluid();
  };
  window.addEventListener('topo-instelling', bijwerken);
  rechts.append(geluidKnop);
  kop.append(titelEl, rechts);
  container.prepend(kop);
  return { kop, titel: titelEl, rechts, terugKnop, zetTitel: (t) => { titelEl.textContent = t; } };
}

// Voortgangsbalk met tekst "12 van 41".
export function maakVoortgang(container) {
  const wrap = el('div', 'voortgang');
  const balk = el('div', 'voortgang-balk');
  const vul = el('div', 'voortgang-vul');
  balk.append(vul);
  const tekst = el('span', 'voortgang-tekst', '0 van 0');
  wrap.append(balk, tekst);
  container.append(wrap);
  return {
    element: wrap,
    zet(gedaan, totaal) {
      const p = totaal > 0 ? Math.max(0, Math.min(1, gedaan / totaal)) : 0;
      vul.style.width = (p * 100) + '%';
      tekst.textContent = `${gedaan} van ${totaal}`;
    },
  };
}

// Reeksteller: rond label "Reeks 4". Springt bij +1, kleurt oranje vanaf 5 en rood-oranje vanaf 10.
// Vlam groeit bij 10, 20 en 30+. Met opdrachtId erbij: toont "Record N", bewaart een nieuw record
// meteen en viert het eenmalig (banner, confetti, geluid) als het oude record (> 0) wordt gepasseerd.
export function maakReeks(container, { opdrachtId } = {}) {
  const label = el('div', 'reeks');
  const vlam = el('span', 'reeks-vlam', '\uD83D\uDD25');
  const woord = el('span', 'reeks-woord', 'Reeks');
  const getal = el('b', 'reeks-getal', '0');
  label.append(vlam, woord, getal);
  const recordEl = el('span', 'reeks-record');
  recordEl.hidden = true;
  const houder = el('div', 'reeks-houder');
  houder.append(label, recordEl);
  container.append(houder);
  const oud = opdrachtId ? opslag.record(opdrachtId) : 0; // record aan het begin van de ronde
  let gevierd = false;
  let piek = 0; // hoogste reeks in deze ronde die boven het oude record kwam
  const toonRecord = (n) => {
    const r = Math.max(oud, n);
    recordEl.hidden = !opdrachtId || r <= 0;
    recordEl.textContent = 'Record ' + r;
  };
  toonRecord(0);
  let vorige = 0;
  return {
    element: label,
    nieuwRecord: () => piek,
    zet(n) {
      getal.textContent = String(n);
      label.classList.toggle('is-warm', n >= 5 && n < 10);
      label.classList.toggle('is-heet', n >= 10);
      label.classList.toggle('vlam-1', n >= 10 && n < 20);
      label.classList.toggle('vlam-2', n >= 20 && n < 30);
      label.classList.toggle('vlam-3', n >= 30);
      if (opdrachtId) {
        const boven = oud > 0 && n > oud;
        label.classList.toggle('is-record', boven);
        if (n > oud) { opslag.bewaarRecord(opdrachtId, n); if (oud > 0) piek = Math.max(piek, n); }
        toonRecord(n);
        if (boven && !gevierd) { gevierd = true; vierRecord(); }
      }
      if (n > vorige) {
        label.classList.remove('springt');
        void label.offsetWidth;
        label.classList.add('springt');
      } else if (n < vorige) {
        // laat zien hoeveel er af gaat, bijvoorbeeld "-2"
        const min = el('span', 'reeks-min', '\u2212' + (vorige - n));
        label.append(min);
        setTimeout(() => min.remove(), 1200);
      }
      vorige = n;
    },
  };
}

// Feestmoment bij een nieuw reeksrecord: banner, confetti en geluid (app.geluid regelt aan/uit).
function vierRecord() {
  const banner = el('div', 'record-banner', '\uD83D\uDD25 Nieuw record! \uD83D\uDD25');
  banner.setAttribute('role', 'status');
  document.body.append(banner);
  setTimeout(() => banner.remove(), 2400);
  try { appRef && appRef.effecten && appRef.effecten.confetti(); } catch (e) { console.error(e); }
  try { appRef && appRef.geluid && appRef.geluid.mijlpaal(); } catch (e) { console.error(e); }
}

// Knoppen rechtsonder op de kaart: + - passend Belgie. container krijgt position: relative via CSS.
export function maakKaartKnoppen(container, kaart) {
  const rij = el('div', 'kaartknoppen');
  const maak = (inhoud, label, actie, klasse) => {
    const b = el('button', 'kaartknop' + (klasse ? ' ' + klasse : ''));
    b.type = 'button';
    b.setAttribute('aria-label', label);
    if (typeof inhoud === 'string') b.textContent = inhoud; else b.append(inhoud);
    // een tik op deze knoppen mag de kaart niet raken
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); try { actie(); } catch (err) { console.error(err); } });
    rij.append(b);
    return b;
  };
  maak(icoon('plus'), 'Inzoomen', () => kaart.zoom(1.5));
  maak(icoon('min'), 'Uitzoomen', () => kaart.zoom(1 / 1.5));
  maak(icoon('passend'), 'Hele kaart', () => kaart.passend());
  maak('België', 'Zoom naar de uitsnede België', () => kaart.naarUitsnede('belgie'), 'kaartknop-tekst');
  container.append(rij);
  return rij;
}

// Sterren (inline SVG, goud of grijs). aantal van max.
export function maakSterren(aantal, max = 3, klasse = '') {
  const wrap = el('span', 'sterren' + (klasse ? ' ' + klasse : ''));
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', `${aantal} van ${max} sterren`);
  for (let i = 1; i <= max; i++) wrap.append(maakSter(i <= aantal));
  return wrap;
}

export function maakSter(vol) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'ster ' + (vol ? 'ster-vol' : 'ster-leeg'));
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<path d="M12 2.5l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.7 5.9 21.1l1.4-6.8L2.2 9.6l6.9-.8z" stroke-linejoin="round"/>';
  return s;
}

// Code van een item in zijn eigen stijl (kleur, vet, schuin) uit opdracht.codestijlen.
export function maakCode(item, opdracht, klasse = 'code-chip') {
  const stijl = (opdracht.codestijlen && opdracht.codestijlen[item.stijl]) || {};
  const s = el('span', klasse, item.code);
  if (stijl.kleur) s.style.color = stijl.kleur;
  s.style.fontWeight = stijl.vet ? '700' : '400';
  s.style.fontStyle = stijl.schuin ? 'italic' : 'normal';
  return s;
}

export function cijferTekst(c) {
  return (Math.round(c * 10) / 10).toFixed(1).replace('.', ',');
}

const MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
export function datumKort(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return `${d.getDate()} ${MAANDEN[d.getMonth()]}`;
}
