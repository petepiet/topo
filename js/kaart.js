// kaart.js - kaartviewer voor alle oefenschermen (taak 3)
// Zie ONTWERP.md 4.2 (viewer), 4.3 (raakregel), 7.0 (contract).
//
// Extra's bovenop het contract (alleen toevoegingen, niets weggehaald):
//   wisMarkering(itemId?, soort?)       tweede parameter: alleen die soort wissen
//   zetNaam(itemId, tekst, {neutraal, sleutel})   sleutel: meerdere pillen op dezelfde plek (toets slepen)
//   zetPunt(clientX, clientY) / wisPunten()       neutrale stip waar getikt is (toets aanwijzen)
//   kaartOpPunt(clientX, clientY) -> "hoofd" | "belgie"
//   eenheidPerPx()                      SVG-eenheden per CSS-pixel
//   export bevestig(tekst, opties)      kleine ja/nee-dialoog (voor Inleveren)

const NS = "http://www.w3.org/2000/svg";
const RAAKSTRAAL = 24; // CSS-px (4.3)
const MIN_ZOOM = 1;
const MAX_ZOOM = 6;
const TIK_MS = 350;
const TIK_PX = 10;

const KLEUR_HINT = "#ff8a00";
const KLEUR_FOUT = "#e5484d";

function el(naam, attrs = {}, ouder = null) {
  const e = document.createElementNS(NS, naam);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (ouder) ouder.appendChild(e);
  return e;
}

function begrens(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}

function middenVan(r) {
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function maakKaart(container, svgTekst, { opdracht } = {}) {
  const items = (opdracht && opdracht.items) || [];
  const itemPerId = new Map(items.map((i) => [i.id, i]));

  // ---------- SVG inline zetten ----------
  container.classList.add("kaart-houder");
  const vak = document.createElement("div");
  vak.className = "kaart-vak";
  container.appendChild(vak);

  const doc = new DOMParser().parseFromString(svgTekst, "image/svg+xml");
  const svg = document.importNode(doc.documentElement, true);
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.classList.add("kaart-svg");
  vak.appendChild(svg);

  const vb0 = (svg.getAttribute("viewBox") || "0 0 1000 1400").split(/[\s,]+/).map(Number);
  const KAART_B = vb0[2];
  const KAART_H = vb0[3];

  // lagen die de app zelf toevoegt (allemaal zonder pointer-events)
  let namenLaag = svg.querySelector("#namen");
  if (!namenLaag) namenLaag = el("g", { id: "namen" }, svg);
  const markLaag = el("g", { id: "markeringen", "pointer-events": "none" });
  svg.insertBefore(markLaag, namenLaag);
  const markPer = {
    hoofd: el("g", { "data-kaartlaag": "hoofd" }, markLaag),
    belgie: el("g", { "data-kaartlaag": "belgie" }, markLaag),
  };
  const heeftKaderClip = !!svg.querySelector("#kader-belgie");
  if (heeftKaderClip) markPer.belgie.setAttribute("clip-path", "url(#kader-belgie)");
  namenLaag.setAttribute("pointer-events", "none");
  const namenPer = {
    hoofd: el("g", { "data-kaartlaag": "hoofd" }, namenLaag),
    belgie: el("g", { "data-kaartlaag": "belgie" }, namenLaag),
  };
  if (heeftKaderClip) namenPer.belgie.setAttribute("clip-path", "url(#kader-belgie)");
  const puntLaag = el("g", { "pointer-events": "none" }, svg);
  const cirkelLaag = el("g", { id: "raakcirkels", "pointer-events": "none" }, svg);

  const kader = svg.querySelector(".kader-belgie");

  // ---------- weergave (viewBox) ----------
  let w0 = KAART_B; // breedte van de "passende" viewBox bij huidige verhouding
  let h0 = KAART_H;
  let zoomNu = 1;
  let vx = 0;
  let vy = 0;
  let vw = KAART_B;
  let vh = KAART_H;
  let vernietigd = false;

  function vakRect() {
    return vak.getBoundingClientRect();
  }

  function herbereken(behoudMidden) {
    const r = vakRect();
    if (!r.width || !r.height) return;
    const asp = r.width / r.height;
    const cx = vx + vw / 2;
    const cy = vy + vh / 2;
    h0 = Math.max(KAART_H, KAART_B / asp);
    w0 = h0 * asp;
    vw = w0 / zoomNu;
    vh = h0 / zoomNu;
    if (behoudMidden) {
      vx = cx - vw / 2;
      vy = cy - vh / 2;
    } else {
      vx = (KAART_B - vw) / 2;
      vy = (KAART_H - vh) / 2;
    }
    toepassen();
  }

  function toepassen() {
    // randen: past het venster in de kaart, dan binnen; anders gecentreerd
    if (vw >= KAART_B) vx = (KAART_B - vw) / 2;
    else vx = begrens(vx, 0, KAART_B - vw);
    if (vh >= KAART_H) vy = (KAART_H - vh) / 2;
    else vy = begrens(vy, 0, KAART_H - vh);
    svg.setAttribute("viewBox", `${vx} ${vy} ${vw} ${vh}`);
    werkSchaalAf();
  }

  function eenheidPerPx() {
    const r = vakRect();
    return r.width ? vw / r.width : 1;
  }

  function werkSchaalAf() {
    const upp = eenheidPerPx();
    // brede onzichtbare raaklijnen: minstens ongeveer een vingerbreedte
    const breed = Math.max(14, 30 * upp);
    for (const p of svg.querySelectorAll('[data-rol="raak"][stroke="transparent"]')) {
      p.setAttribute("stroke-width", breed.toFixed(2));
    }
    if (toonRaak) tekenCirkels();
  }

  function clientNaarSvg(cx, cy) {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = svg.createSVGPoint();
    p.x = cx;
    p.y = cy;
    const q = p.matrixTransform(m.inverse());
    return { x: q.x, y: q.y };
  }

  function zoomOpPunt(factor, clientX, clientY) {
    const r = vakRect();
    if (!r.width) return;
    const nieuw = begrens(zoomNu * factor, MIN_ZOOM, MAX_ZOOM);
    if (nieuw === zoomNu) return;
    const p = clientNaarSvg(clientX, clientY);
    const fx = (clientX - r.left) / r.width;
    const fy = (clientY - r.top) / r.height;
    zoomNu = nieuw;
    vw = w0 / zoomNu;
    vh = h0 / zoomNu;
    vx = p.x - fx * vw;
    vy = p.y - fy * vh;
    toepassen();
  }

  function schuifPx(dxPx, dyPx) {
    const upp = eenheidPerPx();
    vx -= dxPx * upp;
    vy -= dyPx * upp;
    toepassen();
  }

  function zetVenster(cx, cy, z) {
    zoomNu = begrens(z, MIN_ZOOM, MAX_ZOOM);
    vw = w0 / zoomNu;
    vh = h0 / zoomNu;
    vx = cx - vw / 2;
    vy = cy - vh / 2;
    toepassen();
  }

  const kaartObj = {};

  kaartObj.zoom = (factor) => {
    const m = middenVan(vakRect());
    zoomOpPunt(factor, m.x, m.y);
  };
  kaartObj.passend = () => {
    zoomNu = 1;
    herbereken(false);
  };
  kaartObj.naarUitsnede = (kaartId = "belgie") => {
    const doel = kaartId === "belgie" ? kader : svg.querySelector(`#${kaartId}`);
    if (!doel) return;
    const b = doel.getBBox();
    const z = Math.min(w0 / (b.width * 1.12), h0 / (b.height * 1.12));
    zetVenster(b.x + b.width / 2, b.y + b.height / 2, z);
  };

  // ---------- raakregel (4.3) ----------
  function kaartIdVan(e) {
    const g = e.closest("[data-kaart]");
    return g ? g.getAttribute("data-kaart") : "hoofd";
  }

  function kaartOpPunt(cx, cy) {
    if (!kader) return "hoofd";
    const p = clientNaarSvg(cx, cy);
    try {
      return kader.isPointInFill(new DOMPoint(p.x, p.y)) ? "belgie" : "hoofd";
    } catch (e) {
      return "hoofd";
    }
  }

  function afstandTotRect(r, x, y) {
    const dx = Math.max(r.left - x, 0, x - r.right);
    const dy = Math.max(r.top - y, 0, y - r.bottom);
    return Math.hypot(dx, dy);
  }

  function itemsOnder(clientX, clientY) {
    const kid = kaartOpPunt(clientX, clientY);
    const groep = svg.querySelector(`[data-kaart="${kid}"]`);
    const resultaat = [];
    const voeg = (id) => {
      if (id && !resultaat.includes(id)) resultaat.push(id);
    };
    if (!groep) return resultaat;

    // 1. stippen, 2. codes (binnen 24 CSS-px)
    const stippen = [];
    const codes = [];
    for (const e of groep.querySelectorAll("[data-item]")) {
      const rol = e.getAttribute("data-rol");
      if (rol === "stip") {
        const m = middenVan(e.getBoundingClientRect());
        const d = Math.hypot(m.x - clientX, m.y - clientY);
        if (d <= RAAKSTRAAL) stippen.push([d, e.getAttribute("data-item")]);
      } else if (rol === "code") {
        const d = afstandTotRect(e.getBoundingClientRect(), clientX, clientY);
        if (d <= RAAKSTRAAL) codes.push([d, e.getAttribute("data-item")]);
      }
    }
    stippen.sort((a, b) => a[0] - b[0]).forEach((s) => voeg(s[1]));
    codes.sort((a, b) => a[0] - b[0]).forEach((s) => voeg(s[1]));

    // 3 + 4. rivieren (raak) en vlakken: alles wat onder het punt ligt
    const hits = document.elementsFromPoint(clientX, clientY).filter((e) => svg.contains(e) && groep.contains(e));
    let opLand = false;
    for (const e of hits) {
      if (e.classList && (e.classList.contains("land") || e.classList.contains("land-overig"))) opLand = true;
      let n = e;
      while (n && n !== svg) {
        if (n.getAttribute && n.hasAttribute("data-item")) voeg(n.getAttribute("data-item"));
        n = n.parentNode;
      }
    }

    // 5. alleen zee: dichtstbijzijnde zeecode op deze deelkaart
    if (!opLand) {
      let best = null;
      for (const e of groep.querySelectorAll('[data-rol="code"]')) {
        const id = e.getAttribute("data-item");
        const item = itemPerId.get(id);
        if (!item || item.soort !== "label") continue;
        const m = middenVan(e.getBoundingClientRect());
        const d = Math.hypot(m.x - clientX, m.y - clientY);
        if (!best || d < best.d) best = { d, id };
      }
      if (best) voeg(best.id);
    }
    return resultaat;
  }
  kaartObj.itemsOnder = itemsOnder;
  kaartObj.kaartOpPunt = kaartOpPunt;
  kaartObj.eenheidPerPx = eenheidPerPx;

  // ---------- muis, touch, wiel ----------
  const wijzers = new Map();
  let gebaar = null; // { zijnTwee, sleep }

  function onDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    wijzers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), geveegd: false });
    try {
      vak.setPointerCapture(e.pointerId);
    } catch (err) {
      /* niet erg */
    }
    if (!gebaar) gebaar = { zijnTwee: false };
    if (wijzers.size >= 2) {
      gebaar.zijnTwee = true;
      const [a, b] = [...wijzers.values()];
      gebaar.afstand = Math.hypot(a.x - b.x, a.y - b.y);
      gebaar.mx = (a.x + b.x) / 2;
      gebaar.my = (a.y + b.y) / 2;
    }
    e.preventDefault();
  }

  function onMove(e) {
    const w = wijzers.get(e.pointerId);
    if (!w) return;
    const dx = e.clientX - w.x;
    const dy = e.clientY - w.y;
    w.x = e.clientX;
    w.y = e.clientY;
    if (wijzers.size >= 2 && gebaar) {
      const [a, b] = [...wijzers.values()];
      const afstand = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      if (gebaar.afstand > 0 && afstand > 0) zoomOpPunt(afstand / gebaar.afstand, mx, my);
      schuifPx(mx - gebaar.mx, my - gebaar.my);
      gebaar.afstand = afstand;
      gebaar.mx = mx;
      gebaar.my = my;
      return;
    }
    if (!w.geveegd && Math.hypot(e.clientX - w.x0, e.clientY - w.y0) > TIK_PX) w.geveegd = true;
    if (w.geveegd && zoomNu > 1.0001 && wijzers.size === 1) schuifPx(dx, dy);
  }

  function onUp(e) {
    const w = wijzers.get(e.pointerId);
    if (!w) return;
    wijzers.delete(e.pointerId);
    const duur = performance.now() - w.t0;
    const afstand = Math.hypot(e.clientX - w.x0, e.clientY - w.y0);
    const wasTik = !gebaar || !gebaar.zijnTwee;
    if (wijzers.size === 0) {
      const g = gebaar;
      gebaar = null;
      if (e.type === "pointerup" && wasTik && g && !w.geveegd && duur <= TIK_MS && afstand < TIK_PX) {
        svg.dispatchEvent(
          new CustomEvent("kaart-tik", {
            bubbles: true,
            detail: { items: itemsOnder(e.clientX, e.clientY), clientX: e.clientX, clientY: e.clientY },
          })
        );
      }
    } else if (wijzers.size === 1) {
      // van twee vingers naar een: geen sprong, en nooit meer een tik
      const rest = [...wijzers.values()][0];
      rest.geveegd = true;
    }
  }

  function onWiel(e) {
    e.preventDefault();
    let d = e.deltaY;
    if (e.deltaMode === 1) d *= 16;
    else if (e.deltaMode === 2) d *= 300;
    zoomOpPunt(Math.exp(-d * 0.0015), e.clientX, e.clientY);
  }

  vak.addEventListener("pointerdown", onDown);
  vak.addEventListener("pointermove", onMove);
  vak.addEventListener("pointerup", onUp);
  vak.addEventListener("pointercancel", onUp);
  vak.addEventListener("wheel", onWiel, { passive: false });
  vak.addEventListener("contextmenu", (e) => e.preventDefault());
  vak.addEventListener("dragstart", (e) => e.preventDefault());

  const waarnemer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => herbereken(true)) : null;
  if (waarnemer) waarnemer.observe(vak);
  else window.addEventListener("resize", () => herbereken(true));

  // ---------- plekken en zichtbaarheid ----------
  function elementenVan(itemId, rol) {
    return [...svg.querySelectorAll(`[data-item="${itemId}"]${rol ? `[data-rol="${rol}"]` : ""}`)];
  }

  function codePlekken(itemId) {
    const r = vakRect();
    const lijst = elementenVan(itemId, "code").map((e) => {
      const m = middenVan(e.getBoundingClientRect());
      const kid = kaartIdVan(e);
      const binnen = m.x >= r.left && m.x <= r.right && m.y >= r.top && m.y <= r.bottom;
      const bedekt = kid === "hoofd" && kaartOpPunt(m.x, m.y) === "belgie";
      return { kaart: kid, x: m.x, y: m.y, zichtbaar: binnen && !bedekt };
    });
    lijst.sort((a, b) => Number(b.zichtbaar) - Number(a.zichtbaar));
    return lijst;
  }
  kaartObj.codePlekken = codePlekken;

  // opties.zoom: altijd minstens zo ver inzoomen, ook als het item al in beeld is
  kaartObj.toon = (itemId, opties = {}) => {
    const plekken = codePlekken(itemId);
    if (!plekken.length) return;
    const r = vakRect();
    const marge = 0.12;
    const goed = (p) => p.x > r.left + r.width * marge && p.x < r.right - r.width * marge && p.y > r.top + r.height * marge && p.y < r.bottom - r.height * marge && !(p.kaart === "hoofd" && kaartOpPunt(p.x, p.y) === "belgie");
    if (!opties.zoom && plekken.some(goed)) return;
    const hoofd = plekken.find((p) => p.kaart === "hoofd" && kaartOpPunt(p.x, p.y) !== "belgie");
    if (!hoofd) {
      kaartObj.naarUitsnede("belgie");
      return;
    }
    const s = clientNaarSvg(hoofd.x, hoofd.y);
    zetVenster(s.x, s.y, Math.max(zoomNu, opties.zoom || 2));
  };

  // ---------- markeren ----------
  const marks = new Map(); // itemId -> Map(soort -> { knopen, timer })

  function klasseNaam(soort) {
    return "is-" + soort;
  }

  function wisSoort(itemId, soort) {
    const m = marks.get(itemId);
    if (!m || !m.has(soort)) return;
    const rec = m.get(soort);
    clearTimeout(rec.timer);
    rec.knopen.forEach((k) => k.remove());
    m.delete(soort);
    if (!m.size) marks.delete(itemId);
    for (const e of elementenVan(itemId)) e.classList.remove(klasseNaam(soort));
  }

  function wisMarkering(itemId, soort) {
    if (itemId === undefined) {
      for (const id of [...marks.keys()]) wisMarkering(id, soort);
      return;
    }
    const m = marks.get(itemId);
    if (!m) return;
    for (const s of [...m.keys()]) if (!soort || s === soort) wisSoort(itemId, s);
  }
  kaartObj.wisMarkering = wisMarkering;

  // kopie van een vorm voor in de markeerlaag (zonder id's en data-attributen)
  function kopieer(orig) {
    const kopie = orig.cloneNode(true);
    const alle = [kopie, ...kopie.querySelectorAll("*")];
    const origAlle = [orig, ...orig.querySelectorAll("*")];
    alle.forEach((k, i) => {
      for (const a of [...k.attributes]) {
        if (a.name === "id" || a.name.startsWith("data-") || a.name === "class" || a.name === "pointer-events" || a.name === "stroke-opacity" || a.name === "fill-opacity") k.removeAttribute(a.name);
      }
      k.setAttribute("pointer-events", "none");
      const o = origAlle[i];
      k.__o = o;
    });
    return kopie;
  }

  // wikkel in clip-path van de oorspronkelijke bovenliggende laag (gebergte)
  function metClip(orig, knoop) {
    let n = orig.parentNode;
    while (n && n !== svg) {
      if (n.getAttribute && n.hasAttribute("data-kaart")) break;
      if (n.getAttribute && n.getAttribute("clip-path")) {
        const g = el("g", { "clip-path": n.getAttribute("clip-path") });
        g.appendChild(knoop);
        return g;
      }
      n = n.parentNode;
    }
    return knoop;
  }

  const VORMEN = new Set(["path", "ellipse", "circle", "polygon", "rect", "polyline", "line"]);

  // stijl een kopie als gevulde vorm of als lijn
  function kleurKopie(kopie, { vulling, lijn, lijnBreedte, extraBreedte = 0, vulOpacity = 1 }) {
    for (const k of [kopie, ...kopie.querySelectorAll("*")]) {
      if (!VORMEN.has(k.localName)) continue;
      const o = k.__o;
      const cs = o ? getComputedStyle(o) : null;
      const isLijn = cs ? cs.fill === "none" : k.getAttribute("fill") === "none";
      if (isLijn) {
        const b = cs ? parseFloat(cs.strokeWidth) || 1.6 : 1.6;
        k.setAttribute("fill", "none");
        k.setAttribute("stroke", lijn);
        k.setAttribute("stroke-width", String(lijnBreedte ? lijnBreedte(b) : b + extraBreedte));
        k.setAttribute("stroke-linecap", "round");
        k.setAttribute("stroke-linejoin", "round");
        k.style.opacity = vulOpacity < 1 ? String(Math.max(vulOpacity, 0.5)) : "1";
      } else if (vulling) {
        k.setAttribute("fill", vulling);
        k.setAttribute("stroke", lijn && !vulling ? lijn : "none");
        k.style.opacity = "1";
      } else {
        k.setAttribute("fill", "none");
        k.setAttribute("stroke", lijn);
        k.setAttribute("stroke-width", String(extraBreedte || 3));
        k.setAttribute("stroke-linejoin", "round");
        k.style.opacity = "1";
      }
    }
  }

  function ring(laagKaart, cx, cy, r, attrs) {
    return el("circle", Object.assign({ cx, cy, r, fill: "none", "pointer-events": "none" }, attrs), markPer[laagKaart] || markPer.hoofd);
  }

  function schaalBox(knoop) {
    knoop.style.transformBox = "fill-box";
    knoop.style.transformOrigin = "center";
  }

  function codeBox(e) {
    const b = e.getBBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  }

  function markeer(itemId, soort) {
    if (!itemPerId.has(itemId) && !elementenVan(itemId).length) return;
    wisSoort(itemId, soort);
    const knopen = [];
    let duur = 0; // 0 = blijft
    const plaats = (orig, knoop) => {
      const laag = markPer[kaartIdVan(orig)] || markPer.hoofd;
      laag.appendChild(knoop);
      knopen.push(knoop);
    };
    const els = elementenVan(itemId);

    for (const orig of els) {
      const rol = orig.getAttribute("data-rol");
      const kid = kaartIdVan(orig);

      if (soort === "focus") {
        if (rol === "code") {
          const c = codeBox(orig);
          const r = ring(kid, c.x, c.y, 18, { stroke: KLEUR_HINT, "stroke-width": 2 });
          const a = el("animate", { attributeName: "r", values: "14;22;14", dur: "1.2s", repeatCount: "indefinite" }, r);
          knopen.push(r);
          void a;
        }
        continue;
      }

      if (rol === "vlak" || rol === "lijn") {
        const kopie = kopieer(orig);
        let anim = null;
        if (soort === "goed") {
          kleurKopie(kopie, { vulling: "#fff", lijn: "#e8f4ff", lijnBreedte: (b) => b * 3 });
          kopie.style.opacity = "0";
          duur = 600;
          anim = [{ opacity: 0 }, { opacity: 0.55 }, { opacity: 0 }];
        } else if (soort === "fout") {
          kleurKopie(kopie, { vulling: KLEUR_FOUT, lijn: KLEUR_FOUT, lijnBreedte: (b) => b * 3 });
          duur = 300;
          anim = [{ opacity: 0 }, { opacity: 0.35 }, { opacity: 0 }];
        } else if (soort === "hint") {
          kleurKopie(kopie, { vulling: null, lijn: KLEUR_HINT, extraBreedte: 3, lijnBreedte: (b) => b + 4 });
          duur = 2000;
        } else if (soort === "zweef") {
          kleurKopie(kopie, { vulling: null, lijn: "#fff", extraBreedte: 1.6, lijnBreedte: (b) => b + 2, vulOpacity: 0.6 });
          // zacht oplichten van het vlak zelf
          for (const k of [kopie, ...kopie.querySelectorAll("*")]) {
            if (VORMEN.has(k.localName) && k.getAttribute("fill") === "none" && k.getAttribute("stroke") === "#fff" && k.getAttribute("stroke-linecap") !== "round") {
              k.setAttribute("fill", "rgba(255,255,255,0.22)");
            }
          }
        } else if (soort === "neutraal") {
          kleurKopie(kopie, { vulling: null, lijn: "#666", extraBreedte: 1.6, lijnBreedte: (b) => b + 2, vulOpacity: 0.6 });
        }
        const knoop = metClip(orig, kopie);
        plaats(orig, knoop);
        if (anim && kopie.animate) {
          const a = kopie.animate(anim, { duration: duur, easing: "ease-in-out", fill: "both" });
          void a;
        } else if (soort === "hint" && kopie.animate) {
          kopie.animate(
            [{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }],
            { duration: 2000 / 3, iterations: 3 }
          );
        }
      } else if (rol === "stip") {
        const cx = parseFloat(orig.getAttribute("cx"));
        const cy = parseFloat(orig.getAttribute("cy"));
        if (soort === "goed" || soort === "fout") {
          const r = ring(kid, cx, cy, 26, soort === "goed" ? { stroke: "#fff", "stroke-width": 3 } : { stroke: KLEUR_FOUT, "stroke-width": 3 });
          schaalBox(r);
          duur = soort === "goed" ? 500 : 300;
          if (r.animate) r.animate([{ transform: "scale(0.154)", opacity: 1 }, { transform: "scale(1)", opacity: 0 }], { duration: duur, easing: "ease-out", fill: "both" });
          knopen.push(r);
        } else if (soort === "hint") {
          const r = ring(kid, cx, cy, 13, { stroke: KLEUR_HINT, "stroke-width": 3 });
          duur = 2000;
          if (r.animate) r.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], { duration: 2000 / 3, iterations: 3 });
          knopen.push(r);
        } else if (soort === "zweef") {
          knopen.push(ring(kid, cx, cy, 9, { stroke: "#fff", "stroke-width": 1.6 }));
        } else if (soort === "neutraal") {
          knopen.push(ring(kid, cx, cy, 9, { stroke: "#666", "stroke-width": 1.6 }));
        }
      } else if (rol === "code" && soort === "hint") {
        const c = codeBox(orig);
        const r = ring(kid, c.x, c.y, 17, { stroke: KLEUR_HINT, "stroke-width": 3 });
        if (r.animate) r.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], { duration: 2000 / 3, iterations: 3 });
        knopen.push(r);
      }
    }

    if (!knopen.length && soort !== "focus") {
      // wel de klasse zetten, ook als er niets te tekenen viel
    }
    for (const e of els) e.classList.add(klasseNaam(soort));
    const rec = { knopen, timer: 0 };
    if (duur) rec.timer = setTimeout(() => wisSoort(itemId, soort), duur + 30);
    if (!marks.has(itemId)) marks.set(itemId, new Map());
    marks.get(itemId).set(soort, rec);
  }
  kaartObj.markeer = markeer;

  // ---------- namen (pillen) ----------
  const pillen = new Map(); // sleutel -> { groepen }

  function zetNaam(itemId, tekst, opties = {}) {
    const neutraal = !!opties.neutraal;
    const sleutel = opties.sleutel || itemId;
    wisPil(sleutel);
    const groepen = [];
    const bestaand = [...namenLaag.querySelectorAll(`[data-plek="${itemId}"]`)];
    for (const codeEl of elementenVan(itemId, "code")) {
      const kid = kaartIdVan(codeEl);
      const laag = namenPer[kid] || namenPer.hoofd;
      const b = codeEl.getBBox();
      const g = el("g", { class: "naam-pil" + (neutraal ? " naam-pil-neutraal" : ""), "data-plek": itemId, "data-sleutel": sleutel, "data-kaart-pil": kid }, laag);
      const rect = el("rect", { rx: 8, ry: 8, height: 20 }, g);
      const t = el("text", { "text-anchor": "start", "dominant-baseline": "central" }, g);
      t.textContent = tekst;
      let tw = 0;
      try {
        tw = t.getComputedTextLength();
      } catch (e) {
        tw = 0;
      }
      if (!tw) tw = tekst.length * 7.2;
      const breedte = tw + 14;
      const stapel = bestaand.filter((n) => n.getAttribute("data-kaart-pil") === kid).length;
      const naarLinks = b.x + b.width + 4 + breedte > KAART_B - 6;
      const px = naarLinks ? b.x - 4 - breedte : b.x + b.width + 4;
      const py = b.y + b.height / 2 - 10 + stapel * 22;
      rect.setAttribute("x", px);
      rect.setAttribute("y", py);
      rect.setAttribute("width", breedte);
      t.setAttribute("x", px + 7);
      t.setAttribute("y", py + 10.5);
      schaalBox(g);
      if (g.animate) g.animate([{ transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 150, easing: "ease-out" });
      groepen.push(g);
    }
    pillen.set(sleutel, { groepen });
  }

  function wisPil(sleutel) {
    const p = pillen.get(sleutel);
    if (!p) return;
    p.groepen.forEach((g) => g.remove());
    pillen.delete(sleutel);
  }

  kaartObj.zetNaam = zetNaam;
  kaartObj.wisNamen = () => {
    for (const p of pillen.values()) p.groepen.forEach((g) => g.remove());
    pillen.clear();
  };

  // ---------- neutrale punten (toets aanwijzen) ----------
  kaartObj.zetPunt = (clientX, clientY) => {
    const s = clientNaarSvg(clientX, clientY);
    const upp = eenheidPerPx();
    const c = el("circle", { cx: s.x, cy: s.y, r: 6 * upp, class: "tik-punt" }, puntLaag);
    const kid = kaartOpPunt(clientX, clientY);
    if (kid === "belgie" && heeftKaderClip) c.setAttribute("clip-path", "url(#kader-belgie)");
    return c;
  };
  kaartObj.wisPunten = () => {
    while (puntLaag.firstChild) puntLaag.removeChild(puntLaag.firstChild);
  };

  // ---------- raakvlakken tonen (correctiescherm) ----------
  let toonRaak = false;
  function tekenCirkels() {
    while (cirkelLaag.firstChild) cirkelLaag.removeChild(cirkelLaag.firstChild);
    const r = RAAKSTRAAL * eenheidPerPx();
    for (const e of svg.querySelectorAll('[data-rol="stip"]')) {
      el("circle", { cx: e.getAttribute("cx"), cy: e.getAttribute("cy"), r, class: "raak-cirkel" }, cirkelLaag);
    }
    for (const e of svg.querySelectorAll('[data-rol="code"]')) {
      const c = codeBox(e);
      el("circle", { cx: c.x, cy: c.y, r, class: "raak-cirkel" }, cirkelLaag);
    }
  }
  kaartObj.toonRaakvlakken = (aan) => {
    toonRaak = !!aan;
    svg.classList.toggle("toon-raak", toonRaak);
    if (toonRaak) tekenCirkels();
    else while (cirkelLaag.firstChild) cirkelLaag.removeChild(cirkelLaag.firstChild);
  };

  // ---------- opruimen ----------
  kaartObj.svg = svg;
  kaartObj.vak = vak;
  kaartObj.vernietig = () => {
    if (vernietigd) return;
    vernietigd = true;
    wisMarkering();
    if (waarnemer) waarnemer.disconnect();
    vak.removeEventListener("pointerdown", onDown);
    vak.removeEventListener("pointermove", onMove);
    vak.removeEventListener("pointerup", onUp);
    vak.removeEventListener("pointercancel", onUp);
    vak.removeEventListener("wheel", onWiel);
    wijzers.clear();
    vak.remove();
    container.classList.remove("kaart-houder");
  };

  herbereken(false);
  return kaartObj;
}

// ---------- kleine ja/nee-dialoog (voor Inleveren) ----------
export function bevestig(tekst, { ja = "Ja, inleveren", nee = "Nee, verder" } = {}) {
  return new Promise((klaar) => {
    const laag = document.createElement("div");
    laag.className = "bevestig-laag";
    laag.innerHTML = `<div class="bevestig-doos" role="dialog" aria-modal="true"><p></p><div class="bevestig-knoppen"><button type="button" class="oef-knop bevestig-nee"></button><button type="button" class="oef-knop oef-knop-hoofd bevestig-ja"></button></div></div>`;
    laag.querySelector("p").textContent = tekst;
    laag.querySelector(".bevestig-nee").textContent = nee;
    laag.querySelector(".bevestig-ja").textContent = ja;
    const sluit = (antwoord) => {
      laag.remove();
      klaar(antwoord);
    };
    laag.querySelector(".bevestig-nee").addEventListener("click", () => sluit(false));
    laag.querySelector(".bevestig-ja").addEventListener("click", () => sluit(true));
    document.body.appendChild(laag);
    laag.querySelector(".bevestig-ja").focus();
  });
}
