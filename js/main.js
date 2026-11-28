// Opstarten, router (hash) en het app-object.
import * as opslag from './opslag.js';
import * as ui from './ui.js';
import { laadOpdracht, laadIndex } from './opdracht.js';

const wortel = document.getElementById('app');

// Ontbrekende module (andere taak nog niet klaar): een stil nep-object dat niets doet.
function nepModule() {
  return new Proxy({ __nep: true }, {
    get(doel, naam) {
      if (naam in doel) return doel[naam];
      if (naam === 'then') return undefined;
      if (naam === 'isAan') return () => false;
      return () => Promise.resolve();
    },
  });
}

async function probeer(pad) {
  try { return await import(pad); }
  catch (e) { console.warn(`Module ${pad} niet geladen:`, e.message); return null; }
}

const app = {
  opslag,
  ui,
  geluid: nepModule(),
  effecten: nepModule(),
  ga,
  laadOpdracht,
};
ui.koppel(app);

// ---------- router ----------

const OEFENVORMEN = ['slepen', 'aanwijzen', 'typen'];
let wachtend = null;      // { scherm, params } van app.ga, voor de hashchange die erop volgt
let huidig = null;        // { naam, module, container }
let teller = 0;

function hashVoor(scherm, params = {}) {
  const id = params.opdrachtId;
  switch (scherm) {
    case 'start': return '#/start';
    case 'profielen': return '#/profielen';
    case 'kiezen': return `#/opdracht/${id}`;
    case 'slepen': case 'aanwijzen': case 'typen':
      return `#/${params.modus === 'toets' ? 'toets' : 'oefen'}/${id}/${scherm}`;
    case 'uitslag': return params.test ? '#/uitslag/test' : `#/uitslag/${id}`;
    case 'correctie': return `#/correctie/${id}`;
    default: return '#/start';
  }
}

function ga(scherm, params = {}) {
  wachtend = { scherm, params };
  const h = hashVoor(scherm, params);
  if (location.hash !== h) location.hash = h;
  else route();
}

// Hash -> { scherm, params } (params kunnen nog onvolledig zijn); null = terug naar start
function veiligDecode(t) {
  try { return decodeURIComponent(t); } catch (e) { return t; }
}

function leesHash() {
  const delen = location.hash.replace(/^#\/?/, '').split('/').map(veiligDecode).filter(Boolean);
  const [soort, id, vorm] = delen;
  if (!soort || soort === 'start') return { scherm: 'start', params: {} };
  if (soort === 'profielen') {
    // #/profielen/nieuw/Naam1,Naam2 maakt profielen aan (instel-link)
    const nieuw = id === 'nieuw' && vorm ? vorm.split(',') : null;
    return { scherm: 'profielen', params: {}, nieuw };
  }
  if (soort === 'opdracht' && id) return { scherm: 'kiezen', params: { opdrachtId: id } };
  if (soort === 'correctie' && id) return { scherm: 'correctie', params: { opdrachtId: id } };
  if (soort === 'uitslag' && id === 'test') return { scherm: 'uitslag', params: { test: true, opdrachtId: 'west-europa' } };
  if (soort === 'uitslag' && id) return { scherm: 'uitslag', params: { opdrachtId: id }, sessie: true };
  if ((soort === 'oefen' || soort === 'toets') && id && OEFENVORMEN.includes(vorm)) {
    return { scherm: vorm, params: { opdrachtId: id, modus: soort === 'toets' ? 'toets' : 'oefen', vorm }, sessie: true };
  }
  return null;
}

async function route() {
  const r = leesHash();
  const eigen = wachtend;
  wachtend = null;
  if (!r) { location.replace('#/start'); return; }
  if (r.nieuw) {
    try { opslag.maakProfielen(r.nieuw); } catch (e) { console.error(e); }
    location.replace('#/profielen');
    return;
  }
  // Zonder profiel eerst "Wie ben jij?"
  if (r.scherm !== 'profielen' && !opslag.actiefProfiel()) { location.replace('#/profielen'); return; }
  let params = r.params;
  if (eigen && eigen.scherm === r.scherm && eigen.params.opdrachtId === r.params.opdrachtId) {
    params = eigen.params;
  } else if (r.sessie) {
    // Pagina herladen (of terugknop) midden in een ronde: de sessie is weg -> naar het opdrachtscherm
    location.replace(`#/opdracht/${encodeURIComponent(r.params.opdrachtId)}`);
    return;
  }
  await toon(r.scherm, params);
}

function toonFout(container, tekst) {
  container.replaceChildren();
  ui.maakKop(container, 'Topo', { terug: () => ga('start') });
  const vak = ui.el('div', 'melding');
  vak.append(ui.el('p', '', tekst));
  const knop = ui.el('button', 'knop', 'Naar start');
  knop.type = 'button';
  knop.addEventListener('click', () => ga('start'));
  vak.append(knop);
  container.append(vak);
}

async function toon(naam, params) {
  const mijn = ++teller;
  if (huidig) {
    try { huidig.module && huidig.module.sluit && huidig.module.sluit(); } catch (e) { console.error(e); }
    huidig.container.remove();
    huidig = null;
  }
  const container = document.createElement('main');
  container.className = `scherm scherm-${naam}`;
  const module = await probeer(`./schermen/${naam}.js`);
  if (mijn !== teller) return;
  wortel.append(container);
  huidig = { naam, module, container };
  document.title = 'Topo';

  if (!module || typeof module.open !== 'function') {
    toonFout(container, 'Dit scherm is nog niet beschikbaar.');
    return;
  }
  try {
    // opdracht en kaart meegeven als het scherm ze nodig heeft maar ze nog niet heeft
    if (params.opdrachtId && !params.opdracht && ['kiezen', 'correctie', 'uitslag'].includes(naam)) {
      const { opdracht, svgTekst } = await laadOpdracht(params.opdrachtId);
      if (mijn !== teller) return;
      params = Object.assign({}, params, { opdracht, svgTekst });
    }
    await module.open(container, params, app);
  } catch (e) {
    console.error(e);
    if (mijn === teller) toonFout(container, 'Er ging iets mis bij het openen van dit scherm.');
  }
}

// ---------- opstarten ----------

async function start() {
  const [geluid, effecten] = await Promise.all([probeer('./geluid.js'), probeer('./effecten.js')]);
  if (geluid) app.geluid = geluid;
  if (effecten) app.effecten = effecten;
  try { app.geluid.zetAan && app.geluid.zetAan(opslag.instellingen().geluid); } catch (e) { console.error(e); }

  // Geluid mag pas na een tik of toets
  const ontgrendel = () => {
    try { app.geluid.ontgrendel && app.geluid.ontgrendel(); } catch (e) { console.error(e); }
  };
  window.addEventListener('pointerdown', ontgrendel, { once: true, capture: true });
  window.addEventListener('keydown', ontgrendel, { once: true, capture: true });

  window.addEventListener('hashchange', route);
  if (!location.hash || location.hash === '#') location.replace('#/start');
  else route();
}

window.topo = app;  // handig bij testen in de console
start();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service worker niet gestart:', e));
  });
}

export { laadIndex };
