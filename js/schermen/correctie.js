// Correctiescherm (taak 5, ONTWERP 4.12): codes en stippen verslepen, items bewerken en toevoegen,
// raakvlakken tonen, opdracht.json en kaart.svg downloaden, correcties wissen.
import { maakKaart } from "../kaart.js";

const SVGNS = "http://www.w3.org/2000/svg";
const RAAK_STRAAL = 24; // CSS-pixels, zoals raakregel 4.3
const AFSTAND_GREEP = 22; // CSS-pixels rond een code of stip waar je hem nog kunt vastpakken

let staat = null; // alles wat sluit() moet opruimen

export function open(container, params, app) {
  sluit();
  staat = { container, app, opdrachtId: params && params.opdrachtId, opruimen: [] };
  container.innerHTML = "";
  container.classList.add("corr-scherm");
  start(staat).catch((fout) => {
    console.error(fout);
    container.innerHTML = "";
    const p = document.createElement("p");
    p.className = "corr-fout";
    p.textContent = "Kon de opdracht niet laden: " + (fout && fout.message ? fout.message : fout);
    container.appendChild(p);
  });
}

export function sluit() {
  if (!staat) return;
  const s = staat;
  staat = null;
  s.gesloten = true;
  s.opruimen.forEach((f) => { try { f(); } catch (e) { /* niets */ } });
  if (s.kaart) { try { s.kaart.vernietig(); } catch (e) { /* niets */ } }
  if (s.container) { s.container.classList.remove("corr-scherm"); s.container.innerHTML = ""; }
}

/* ---------- opbouw ---------- */

async function start(s) {
  const { app, container } = s;
  const geladen = await app.laadOpdracht(s.opdrachtId);
  if (s.gesloten) return;
  s.opdracht = JSON.parse(JSON.stringify(geladen.opdracht));
  s.opdracht.items.forEach((it) => { if (!it.correctie) it.correctie = {}; });
  s.origineleSvg = geladen.svgTekst;
  s.origineleRoot = new DOMParser().parseFromString(geladen.svgTekst, "image/svg+xml").documentElement;
  s.heeftCorrecties = !!heeftOpgeslagen(app, s.opdrachtId);
  s.gekozen = null;
  s.toonRaak = false;
  s.plaats = null;
  container.innerHTML = "";

  if (app.ui && app.ui.maakKop) app.ui.maakKop(container, "Correctiescherm", { terug: () => app.ga("start") });

  const lijf = el("div", "corr-lijf", container);
  s.kaartvak = el("div", "corr-kaartvak", lijf);
  s.kaartHouder = el("div", "corr-kaart", s.kaartvak);
  s.paneel = el("div", "corr-paneel", lijf);

  s.kaart = maakKaart(s.kaartHouder, geladen.svgTekst, { opdracht: s.opdracht });
  s.svg = s.kaart.svg;
  if (app.ui && app.ui.maakKaartKnoppen) app.ui.maakKaartKnoppen(s.kaartvak, s.kaart);

  slepenAanzetten(s);
  s.svg.addEventListener("kaart-tik", (e) => opKaartTik(s, e.detail));

  // raakcirkels meeschalen bij zoomen en schalen van het venster
  const herteken = () => tekenOverlay(s);
  const mo = new MutationObserver(herteken);
  mo.observe(s.svg, { attributes: true, attributeFilter: ["viewBox"] });
  window.addEventListener("resize", herteken);
  s.opruimen.push(() => { mo.disconnect(); window.removeEventListener("resize", herteken); });

  bouwPaneel(s);
}

function heeftOpgeslagen(app, id) {
  try {
    const c = app.opslag.correcties(id);
    return c && (c.opdracht || c.svg) ? c : null;
  } catch (e) { return null; }
}

function el(tag, klasse, ouder, tekst) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (tekst !== undefined) e.textContent = tekst;
  if (ouder) ouder.appendChild(e);
  return e;
}

function knop(ouder, tekst, klik, klasse) {
  const b = el("button", "corr-knop" + (klasse ? " " + klasse : ""), ouder, tekst);
  b.type = "button";
  b.addEventListener("click", klik);
  return b;
}

/* ---------- paneel ---------- */

function bouwPaneel(s) {
  s.paneel.innerHTML = "";
  s.banner = el("div", "corr-banner", s.paneel, "Er zijn lokale correcties");
  s.banner.hidden = !s.heeftCorrecties;

  const balk = el("div", "corr-balk", s.paneel);
  s.raakKnop = knop(balk, s.toonRaak ? "Raakvlakken verbergen" : "Raakvlakken tonen", () => {
    s.toonRaak = !s.toonRaak;
    s.raakKnop.textContent = s.toonRaak ? "Raakvlakken verbergen" : "Raakvlakken tonen";
    s.raakKnop.classList.toggle("is-aan", s.toonRaak);
    s.kaart.toonRaakvlakken(s.toonRaak);
    tekenOverlay(s);
  });
  s.raakKnop.classList.toggle("is-aan", s.toonRaak);
  knop(balk, "Nieuw item", () => toonFormulier(s, null));
  knop(balk, "Download opdracht.json", () => downloadOpdracht(s));
  knop(balk, "Download kaart.svg", () => downloadSvg(s));
  knop(balk, "Correcties wissen", () => wissen(s), "corr-gevaar");

  s.melding = el("div", "corr-melding", s.paneel);
  s.melding.setAttribute("role", "status");
  s.inhoud = el("div", "corr-inhoud", s.paneel);
  toonLijst(s);
}

function melding(s, tekst) {
  if (s.melding) s.melding.textContent = tekst || "";
}

function toonLijst(s) {
  s.formulier = null;
  s.inhoud.innerHTML = "";
  s.plaats = null;
  const bar = el("div", "corr-gekozen", s.inhoud);
  s.gekozenBar = bar;
  bijwerkenGekozen(s);

  const lijst = el("div", "corr-lijst", s.inhoud);
  s.opdracht.groepen.forEach((g) => {
    const items = s.opdracht.items.filter((it) => it.groep === g.id);
    if (!items.length) return;
    el("h3", "corr-groepkop", lijst, g.naam + " (" + items.length + ")");
    items.forEach((it) => {
      const r = el("button", "corr-regel", lijst);
      r.type = "button";
      r.dataset.item = it.id;
      const c = el("span", "corr-code", r, it.code);
      stijlCode(c, s.opdracht.codestijlen && s.opdracht.codestijlen[it.stijl]);
      el("span", "corr-naam", r, it.naam);
      if (heeftCorrectie(it)) el("span", "corr-vink", r, "verschoven");
      if (s.gekozen === it.id) r.classList.add("is-gekozen");
      r.addEventListener("click", () => kies(s, it.id));
    });
  });
}

function stijlCode(node, st) {
  if (!st) return;
  node.style.color = st.kleur;
  node.style.fontWeight = st.vet ? "700" : "400";
  node.style.fontStyle = st.schuin ? "italic" : "normal";
}

function heeftCorrectie(it) {
  return it.correctie && Object.keys(it.correctie).length > 0;
}

function bijwerkenGekozen(s) {
  const bar = s.gekozenBar;
  if (!bar) return;
  bar.innerHTML = "";
  const it = s.gekozen && itemVan(s, s.gekozen);
  if (!it) {
    bar.textContent = "Tik een item in de lijst. Sleep daarna de code of de stip op de kaart.";
    return;
  }
  el("span", "corr-gekozen-tekst", bar, it.code + "  " + it.naam);
  knop(bar, "Bewerken", () => toonFormulier(s, it));
}

function itemVan(s, id) {
  return s.opdracht.items.find((i) => i.id === id);
}

function kies(s, id) {
  s.gekozen = id;
  s.kaart.wisMarkering();
  s.kaart.markeer(id, "focus");
  s.kaart.toon(id);
  s.inhoud.querySelectorAll(".corr-regel").forEach((r) => r.classList.toggle("is-gekozen", r.dataset.item === id));
  bijwerkenGekozen(s);
  markeerRand(s);
}

// Felle rand om alle onderdelen van het gekozen item (naast het pulseren van kaart.js).
function markeerRand(s) {
  s.svg.querySelectorAll(".corr-gekozen-el").forEach((e) => e.classList.remove("corr-gekozen-el"));
  if (!s.gekozen) return;
  s.svg.querySelectorAll('[data-item="' + cssWaarde(s.gekozen) + '"]').forEach((e) => e.classList.add("corr-gekozen-el"));
}

function cssWaarde(w) { return String(w).replace(/["\\]/g, "\\$&"); }

/* ---------- formulier: bewerken en nieuw item ---------- */

function toonFormulier(s, item) {
  const nieuw = !item;
  s.inhoud.innerHTML = "";
  s.plaats = null;
  const f = el("form", "corr-form", s.inhoud);
  s.formulier = f;
  el("h3", "corr-groepkop", f, nieuw ? "Nieuw item (een stip)" : "Bewerk " + item.naam);

  const veld = (label, node) => {
    const l = el("label", "corr-veld", f);
    el("span", "corr-veldnaam", l, label);
    l.appendChild(node);
    return node;
  };
  const code = veld("Code", Object.assign(document.createElement("input"), { type: "text", value: item ? item.code : "" }));
  const naam = veld("Naam", Object.assign(document.createElement("input"), { type: "text", value: item ? item.naam : "" }));
  const antw = veld("Toegestane schrijfwijzen (één per regel)", Object.assign(document.createElement("textarea"), {
    rows: 4, value: item ? (item.antwoorden || []).join("\n") : "" }));
  const groep = veld("Groep", document.createElement("select"));
  s.opdracht.groepen.forEach((g) => groep.appendChild(Object.assign(document.createElement("option"), { value: g.id, textContent: g.naam })));
  groep.value = item ? item.groep : "plus";
  [code, naam, antw, groep].forEach((n) => { n.autocomplete = "off"; if (n.tagName !== "SELECT") { n.spellcheck = false; } });

  let kaartVinkjes = [];
  if (!nieuw) {
    const rij = el("div", "corr-veld", f);
    el("span", "corr-veldnaam", rij, "Staat op kaart");
    kaartVinkjes = s.opdracht.kaarten.map((k) => {
      const l = el("label", "corr-vink-rij", rij);
      const c = Object.assign(document.createElement("input"), { type: "checkbox", checked: (item.kaarten || []).includes(k.id) });
      l.appendChild(c);
      l.appendChild(document.createTextNode(" " + k.naam));
      return { id: k.id, c };
    });
  } else {
    el("p", "corr-uitleg", f, "Vul in en kies daarna de plek: de nieuwe stip komt op de kaart waar je tikt (hoofdkaart of uitsnede).");
  }

  const acties = el("div", "corr-acties", f);
  const fout = el("div", "corr-fout-tekst", f);
  fout.setAttribute("role", "alert");
  const lees = () => {
    const c = code.value.trim();
    const n = naam.value.trim();
    if (!c || !n) { fout.textContent = "Code en naam zijn verplicht."; return null; }
    const dubbel = s.opdracht.items.find((i) => i.code === c && i !== item);
    if (dubbel) { fout.textContent = "Code " + c + " bestaat al (" + dubbel.naam + ")."; return null; }
    const lijst = antw.value.split("\n").map((x) => x.trim()).filter(Boolean);
    if (!lijst.includes(n)) lijst.unshift(n);
    return { code: c, naam: n, antwoorden: lijst, groep: groep.value };
  };

  if (nieuw) {
    knop(acties, "Kies plek op de kaart", () => {
      const w = lees();
      if (!w) return;
      fout.textContent = "";
      s.plaats = w;
      f.classList.add("is-wachten");
      melding(s, "Tik op de kaart waar de stip van " + w.code + " (" + w.naam + ") moet komen.");
    });
  } else {
    knop(acties, "Bewaar", () => {
      const w = lees();
      if (!w) return;
      const kaarten = kaartVinkjes.filter((k) => k.c.checked).map((k) => k.id);
      if (!kaarten.length) { fout.textContent = "Kies minstens één kaart."; return; }
      Object.assign(item, w, { kaarten });
      s.svg.querySelectorAll('[data-item="' + cssWaarde(item.id) + '"][data-rol="code"]').forEach((t) => { t.textContent = w.code; });
      bewaar(s);
      melding(s, "Bewaard.");
      toonLijst(s);
    });
  }
  knop(acties, "Annuleer", () => { melding(s, ""); toonLijst(s); }, "corr-stil");
  f.addEventListener("submit", (e) => e.preventDefault());
  code.focus();
}

function opKaartTik(s, detail) {
  if (!s.plaats || !detail) return;
  const w = s.plaats;
  const g = kaartGroepOp(s, detail.clientX, detail.clientY);
  if (!g) { melding(s, "Tik binnen de kaart."); return; }
  const kaartId = g.dataset.kaart;
  const p = naarSvg(g, detail.clientX, detail.clientY);
  const id = uniekId(s, w.naam);
  const soortStijl = "plus-stad";
  const item = {
    id, code: w.code, naam: w.naam, groep: w.groep, soort: "stip", stijl: soortStijl,
    antwoorden: w.antwoorden, kaarten: [kaartId],
    geo: { punt: [0, 0], codeKant: { [kaartId]: "rechts" } },
    correctie: { [kaartId]: { stip: [r1(p.x), r1(p.y)], code: [r1(p.x + 5), r1(p.y)] } }
  };
  s.opdracht.items.push(item);

  const stipLaag = g.querySelector(".laag-stippen") || g;
  const codeLaag = g.querySelector(".laag-codes") || g;
  const c = document.createElementNS(SVGNS, "circle");
  c.setAttribute("id", kaartId + "-" + id + "-stip");
  c.setAttribute("data-item", id);
  c.setAttribute("data-rol", "stip");
  c.setAttribute("class", "stip");
  c.setAttribute("cx", r1(p.x));
  c.setAttribute("cy", r1(p.y));
  c.setAttribute("r", "3.2");
  stipLaag.appendChild(c);
  const t = document.createElementNS(SVGNS, "text");
  t.setAttribute("id", kaartId + "-" + id + "-code");
  t.setAttribute("data-item", id);
  t.setAttribute("data-rol", "code");
  t.setAttribute("class", "code code-" + soortStijl);
  t.setAttribute("text-anchor", "start");
  t.setAttribute("dominant-baseline", "central");
  t.setAttribute("x", r1(p.x + 5));
  t.setAttribute("y", r1(p.y));
  t.textContent = w.code;
  codeLaag.appendChild(t);

  s.plaats = null;
  bewaar(s);
  melding(s, "Item " + w.code + " toegevoegd op " + (kaartId === "belgie" ? "de uitsnede" : "de hoofdkaart") + ".");
  toonLijst(s);
  kies(s, id);
  tekenOverlay(s);
}

function uniekId(s, naam) {
  const basis = naam.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
  let id = basis;
  let n = 2;
  while (s.opdracht.items.some((i) => i.id === id)) id = basis + "-" + n++;
  return id;
}

/* ---------- coördinaten ---------- */

const r1 = (x) => Math.round(x * 10) / 10;

function naarSvg(groep, clientX, clientY) {
  const svg = groep.ownerSVGElement || groep;
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  return pt.matrixTransform(groep.getScreenCTM().inverse());
}

function kaartGroepOp(s, x, y) {
  const lijst = document.elementsFromPoint(x, y);
  for (const e of lijst) {
    const g = e.closest && e.closest("g[data-kaart]");
    if (g && s.svg.contains(g)) return g;
  }
  return null;
}

function kaartVan(node) {
  const g = node.closest("g[data-kaart]");
  return g ? g.dataset.kaart : null;
}

/* ---------- verslepen met muis en vinger ---------- */

function slepenAanzetten(s) {
  const vak = s.kaartHouder;
  let sleep = null;

  const kandidaten = () => Array.from(s.svg.querySelectorAll('[data-rol="code"], [data-rol="stip"]'))
    .filter((e) => e.getAttribute("data-item"));

  // De dichtstbijzijnde code of stip binnen een vingerbreed; een stip wint bij gelijke afstand.
  function zoek(x, y) {
    let beste = null;
    let bestAfstand = AFSTAND_GREEP;
    for (const e of kandidaten()) {
      const r = e.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      const dx = Math.max(r.left - x, 0, x - r.right);
      const dy = Math.max(r.top - y, 0, y - r.bottom);
      let d = Math.hypot(dx, dy);
      if (e.getAttribute("data-rol") === "stip") d -= 0.5;
      if (d < bestAfstand) { bestAfstand = d; beste = e; }
    }
    return beste;
  }

  const posVan = (e) => e.tagName.toLowerCase() === "circle"
    ? [parseFloat(e.getAttribute("cx")), parseFloat(e.getAttribute("cy"))]
    : [parseFloat(e.getAttribute("x")), parseFloat(e.getAttribute("y"))];
  const zetPos = (e, x, y) => {
    if (e.tagName.toLowerCase() === "circle") { e.setAttribute("cx", r1(x)); e.setAttribute("cy", r1(y)); }
    else { e.setAttribute("x", r1(x)); e.setAttribute("y", r1(y)); }
  };

  function omlaag(e) {
    if (sleep || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (!e.isPrimary) return;
    if (s.plaats) return; // tijdens plaatsen is een tik een plek kiezen
    const doel = zoek(e.clientX, e.clientY);
    if (!doel) return;
    e.stopPropagation();
    e.preventDefault();
    const groep = doel.closest("g[data-kaart]");
    const itemId = doel.getAttribute("data-item");
    const kaartId = groep.dataset.kaart;
    const delen = [doel];
    if (doel.getAttribute("data-rol") === "stip") {
      // de code van dezelfde stad op dezelfde kaart gaat mee
      groep.querySelectorAll('[data-item="' + cssWaarde(itemId) + '"][data-rol="code"]').forEach((c) => delen.push(c));
    }
    const start = naarSvg(groep, e.clientX, e.clientY);
    sleep = {
      id: e.pointerId, groep, itemId, kaartId, start, delen,
      begin: delen.map(posVan), bewogen: false, startX: e.clientX, startY: e.clientY
    };
    try { vak.setPointerCapture(e.pointerId); } catch (x) { /* niets */ }
    doel.classList.add("corr-sleept");
    if (s.gekozen !== itemId) kies(s, itemId);
  }

  function beweeg(e) {
    if (!sleep || e.pointerId !== sleep.id) return;
    e.preventDefault();
    if (!sleep.bewogen && Math.hypot(e.clientX - sleep.startX, e.clientY - sleep.startY) < 2) return;
    sleep.bewogen = true;
    const nu = naarSvg(sleep.groep, e.clientX, e.clientY);
    const dx = nu.x - sleep.start.x;
    const dy = nu.y - sleep.start.y;
    sleep.delen.forEach((d, i) => zetPos(d, sleep.begin[i][0] + dx, sleep.begin[i][1] + dy));
    if (s.toonRaak) tekenOverlay(s);
  }

  function los(e) {
    if (!sleep || e.pointerId !== sleep.id) return;
    const sl = sleep;
    sleep = null;
    try { vak.releasePointerCapture(e.pointerId); } catch (x) { /* niets */ }
    sl.delen.forEach((d) => d.classList.remove("corr-sleept"));
    if (!sl.bewogen) return;
    const item = itemVan(s, sl.itemId);
    if (!item) return;
    if (!item.correctie) item.correctie = {};
    const c = item.correctie[sl.kaartId] || (item.correctie[sl.kaartId] = {});
    sl.delen.forEach((d) => {
      const p = posVan(d);
      c[d.getAttribute("data-rol")] = [r1(p[0]), r1(p[1])];
    });
    bewaar(s);
    toonLijstBehoudKeuze(s);
  }

  vak.addEventListener("pointerdown", omlaag, true);
  vak.addEventListener("pointermove", beweeg);
  vak.addEventListener("pointerup", los);
  vak.addEventListener("pointercancel", los);
  s.opruimen.push(() => {
    vak.removeEventListener("pointerdown", omlaag, true);
    vak.removeEventListener("pointermove", beweeg);
    vak.removeEventListener("pointerup", los);
    vak.removeEventListener("pointercancel", los);
  });
}

// Lijst opnieuw tekenen (het "verschoven"-label) zonder een open formulier weg te halen.
function toonLijstBehoudKeuze(s) {
  if (s.formulier) return;
  const top = s.inhoud.querySelector(".corr-lijst");
  const scroll = top ? top.scrollTop : 0;
  toonLijst(s);
  const nieuw = s.inhoud.querySelector(".corr-lijst");
  if (nieuw) nieuw.scrollTop = scroll;
}

/* ---------- raakvlakken en 24 px-cirkels ---------- */

function tekenOverlay(s) {
  if (!s.svg) return;
  s.svg.querySelectorAll(".corr-overlay").forEach((n) => n.remove());
  if (!s.toonRaak) return;
  s.svg.querySelectorAll("g[data-kaart]").forEach((g) => {
    const m = g.getScreenCTM();
    if (!m) return;
    const schaal = Math.sqrt(m.a * m.a + m.b * m.b) || 1;
    const r = RAAK_STRAAL / schaal;
    const laag = document.createElementNS(SVGNS, "g");
    laag.setAttribute("class", "corr-overlay");
    laag.setAttribute("pointer-events", "none");
    g.querySelectorAll('[data-rol="stip"], [data-rol="code"]').forEach((e) => {
      let cx; let cy;
      if (e.tagName.toLowerCase() === "circle") { cx = parseFloat(e.getAttribute("cx")); cy = parseFloat(e.getAttribute("cy")); }
      else {
        let b;
        try { b = e.getBBox(); } catch (x) { return; }
        cx = b.x + b.width / 2; cy = b.y + b.height / 2;
      }
      if (!isFinite(cx) || !isFinite(cy)) return;
      const c = document.createElementNS(SVGNS, "circle");
      c.setAttribute("cx", cx);
      c.setAttribute("cy", cy);
      c.setAttribute("r", r);
      c.setAttribute("class", "corr-raakcirkel");
      laag.appendChild(c);
    });
    g.appendChild(laag);
  });
}

/* ---------- bewaren, downloaden, wissen ---------- */

// Schone SVG-tekst: zonder markeringen, namen, overlay en zoomstand.
function serialiseerSvg(s) {
  const raakAan = s.toonRaak;
  if (raakAan) s.kaart.toonRaakvlakken(false);
  const kloon = s.svg.cloneNode(true);
  if (raakAan) s.kaart.toonRaakvlakken(true);

  kloon.querySelectorAll(".corr-overlay").forEach((n) => n.remove());
  const namen = kloon.querySelector("#namen");
  if (namen) namen.innerHTML = "";
  // attributen van de wortel terug naar die van het origineel (viewBox, klassen, stijl van kaart.js)
  Array.from(kloon.attributes).forEach((a) => { if (!s.origineleRoot.hasAttribute(a.name)) kloon.removeAttribute(a.name); });
  Array.from(s.origineleRoot.attributes).forEach((a) => kloon.setAttribute(a.name, a.value));
  const schoon = (n) => {
    if (n.classList) {
      Array.from(n.classList).filter((k) => /^is-/.test(k) || k === "corr-gekozen-el" || k === "corr-sleept").forEach((k) => n.classList.remove(k));
      if (n.getAttribute && n.getAttribute("class") === "") n.removeAttribute("class");
    }
  };
  schoon(kloon);
  kloon.querySelectorAll("*").forEach(schoon);
  let tekst = new XMLSerializer().serializeToString(kloon);
  if (!/^<\?xml/.test(tekst)) tekst = '<?xml version="1.0" encoding="UTF-8"?>\n' + tekst;
  return tekst;
}

function bewaar(s) {
  const svg = serialiseerSvg(s);
  try {
    s.app.opslag.bewaarCorrecties(s.opdrachtId, { opdracht: JSON.parse(JSON.stringify(s.opdracht)), svg });
  } catch (e) { console.error("Bewaren mislukt", e); }
  s.heeftCorrecties = true;
  if (s.banner) s.banner.hidden = false;
}

function opdrachtTekst(s) {
  return JSON.stringify(s.opdracht, null, 2) + "\n";
}

function downloadOpdracht(s) {
  download("opdracht.json", opdrachtTekst(s), "application/json");
  melding(s, "opdracht.json gedownload. Zet het in opdrachten/" + s.opdrachtId + "/.");
}

function downloadSvg(s) {
  download("kaart.svg", serialiseerSvg(s), "image/svg+xml");
  melding(s, "kaart.svg gedownload. Zet het in opdrachten/" + s.opdrachtId + "/.");
}

function download(naam, tekst, type) {
  const blob = new Blob([tekst], { type: type + ";charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = naam;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
}

function wissen(s) {
  if (!window.confirm("Alle lokale correcties wissen? De kaart gaat terug naar de bestanden in de projectmap.")) return;
  try { s.app.opslag.wisCorrecties(s.opdrachtId); } catch (e) { console.error(e); }
  const { container, app, opdrachtId } = s;
  const nieuweOpdrachtId = opdrachtId;
  sluit();
  open(container, { opdrachtId: nieuweOpdrachtId }, app);
}
