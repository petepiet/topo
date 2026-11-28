// slepen.js - niveau 1: naamkaartjes naar de kaart slepen (ONTWERP.md 4.6, 4.9, 4.10)
import { maakKaart, bevestig } from "../kaart.js";
import { maakSessie } from "../sessie.js";

const AANTAL_LIGGEND = 8;
const AANTAL_STAAND = 6;
const TOUCH_OFFSET = 56; // px boven de vinger (mikpunt)
const PIJL_HOOGTE = 10;

const GROEP_ENKELVOUD = {
  landen: "land",
  hoofdsteden: "hoofdstad",
  steden: "stad",
  wateren: "water",
  gebieden: "gebied",
  gebergten: "gebergte",
};

let opruimFunctie = null;

export function open(container, params, app) {
  sluit();
  const { opdrachtId, opdracht, svgTekst, itemIds, modus } = params;
  const toets = modus === "toets";
  const items = itemIds.map((id) => opdracht.items.find((i) => i.id === id)).filter(Boolean);
  const itemPerId = new Map(items.map((i) => [i.id, i]));
  const sessie = maakSessie({ items, modus, vorm: "slepen" });

  let gesloten = false;
  const timers = new Set();
  const naTijd = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (!gesloten) fn();
    }, ms);
    timers.add(t);
  };

  // ---------- scherm opbouwen ----------
  container.innerHTML = "";
  container.classList.add("oef-scherm");
  app.ui.maakKop(container, toets ? "Toets - Slepen" : (opdracht.titel || "Topo") + " - Slepen", {
    terug: () => app.ga("kiezen", { opdrachtId }),
  });

  const body = document.createElement("div");
  body.className = "oef-body";
  container.appendChild(body);

  const kaartVlak = document.createElement("section");
  kaartVlak.className = "oef-kaart";
  body.appendChild(kaartVlak);

  const paneel = document.createElement("aside");
  paneel.className = "oef-paneel";
  body.appendChild(paneel);

  let inleverKnop = null;
  if (toets) {
    inleverKnop = document.createElement("button");
    inleverKnop.type = "button";
    inleverKnop.className = "oef-knop oef-inlever";
    inleverKnop.textContent = "Inleveren";
    paneel.appendChild(inleverKnop);
  }

  const rij = document.createElement("div");
  rij.className = "oef-voortgangsrij";
  paneel.appendChild(rij);
  const voortgangHouder = document.createElement("div");
  rij.appendChild(voortgangHouder);
  const voortgang = app.ui.maakVoortgang(voortgangHouder);
  let reeksUi = null;
  if (!toets) {
    const reeksHouder = document.createElement("div");
    rij.appendChild(reeksHouder);
    reeksUi = app.ui.maakReeks(reeksHouder, { opdrachtId });
  }

  const bakje = document.createElement("div");
  bakje.className = "slepen-bakje";
  paneel.appendChild(bakje);

  const kaart = maakKaart(kaartVlak, svgTekst, { opdracht });
  app.ui.maakKaartKnoppen(kaartVlak, kaart);

  // ---------- toestand ----------
  const inBakje = new Map(); // id -> kaartje (element)
  const afgerond = new Set();
  const foutPerId = new Map();
  let bezig = null; // lopende sleepbeweging
  const mql = window.matchMedia("(orientation: portrait)");
  const aantal = () => (mql.matches ? AANTAL_STAAND : AANTAL_LIGGEND);

  const naamDubbel = new Map();
  for (const i of opdracht.items) naamDubbel.set(i.naam, (naamDubbel.get(i.naam) || 0) + 1);

  function werkVoortgangBij() {
    const v = sessie.voortgang();
    voortgang.zet(v.gedaan, v.totaal);
    if (reeksUi) reeksUi.zet(sessie.reeks);
  }

  // ---------- kaartjes in het bakje ----------
  function volgendeUniek() {
    for (let poging = 0; poging < 60; poging++) {
      let it = sessie.volgende();
      if (!it) break;
      if (typeof it === "string") it = itemPerId.get(it);
      if (!it) continue;
      if (inBakje.has(it.id) || afgerond.has(it.id)) continue;
      return it;
    }
    // reserve voor het geval de sessie niets meer geeft maar er nog items open staan
    const rest = items.filter((i) => !inBakje.has(i.id) && !afgerond.has(i.id));
    return rest.length ? rest[Math.floor(Math.random() * rest.length)] : null;
  }

  function maakKaartje(item) {
    const k = document.createElement("div");
    k.className = "naamkaartje is-nieuw";
    k.dataset.item = item.id;
    k.setAttribute("role", "button");
    k.textContent = item.naam;
    if (naamDubbel.get(item.naam) > 1) {
      const hint = document.createElement("small");
      hint.textContent = " (" + (GROEP_ENKELVOUD[item.groep] || item.groep) + ")";
      hint.style.opacity = "0.6";
      hint.style.marginLeft = "6px";
      hint.style.fontSize = "14px";
      k.appendChild(hint);
    }
    k.addEventListener("pointerdown", (e) => beginSleep(e, k, item));
    k.addEventListener("pointermove", beweegSleep);
    k.addEventListener("pointerup", eindeSleep);
    k.addEventListener("pointercancel", annuleerSleep);
    k.addEventListener("lostpointercapture", (e) => {
      if (bezig && bezig.pointerId === e.pointerId && !bezig.afgehandeld) annuleerSleep(e);
    });
    k.addEventListener("animationend", () => k.classList.remove("is-nieuw"));
    return k;
  }

  function vulAan() {
    while (inBakje.size < aantal() && afgerond.size + inBakje.size < items.length) {
      const it = volgendeUniek();
      if (!it) break;
      const k = maakKaartje(it);
      inBakje.set(it.id, k);
      bakje.appendChild(k);
    }
  }

  // ---------- slepen ----------
  let hoverId = null;
  let hoverRaf = 0;
  let hoverPunt = null;

  function inKaart(x, y) {
    const r = kaart.vak.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  function wisHover() {
    if (hoverId) kaart.wisMarkering(hoverId, "zweef");
    hoverId = null;
  }

  function werkHover() {
    hoverRaf = 0;
    if (!bezig || !hoverPunt) return;
    const { x, y } = hoverPunt;
    let nieuw = null;
    if (inKaart(x, y)) nieuw = kaart.itemsOnder(x, y).filter((t) => !afgerond.has(t))[0] || null;
    if (nieuw === hoverId) return;
    wisHover();
    if (nieuw) {
      kaart.markeer(nieuw, "zweef");
      hoverId = nieuw;
    }
  }

  function plaatsZweef(x, y) {
    const z = bezig.zweef;
    z.style.left = x - bezig.breedte / 2 + "px";
    z.style.top = y - bezig.hoogte - PIJL_HOOGTE + "px";
  }

  function beginSleep(e, k, item) {
    if (bezig || gesloten) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    try {
      app.geluid.ontgrendel();
    } catch (err) {
      /* geen geluid is geen ramp */
    }
    const zweef = document.createElement("div");
    zweef.className = "sleep-zweef";
    const kopie = k.cloneNode(true);
    kopie.classList.remove("is-nieuw");
    zweef.appendChild(kopie);
    kopie.style.maxWidth = "280px";
    document.body.appendChild(zweef);
    const zr = zweef.getBoundingClientRect();
    bezig = {
      pointerId: e.pointerId,
      kaartje: k,
      item,
      zweef,
      breedte: zr.width,
      hoogte: zr.height,
      offset: e.pointerType === "mouse" ? 0 : TOUCH_OFFSET,
      afgehandeld: false,
    };
    try {
      k.setPointerCapture(e.pointerId);
    } catch (err) {
      /* niet erg */
    }
    k.classList.add("is-opgepakt");
    beweegNaar(e.clientX, e.clientY);
  }

  function beweegNaar(cx, cy) {
    const ax = cx;
    const ay = cy - bezig.offset;
    bezig.aim = { x: ax, y: ay };
    plaatsZweef(ax, ay);
    hoverPunt = bezig.aim;
    if (!hoverRaf) hoverRaf = requestAnimationFrame(werkHover);
  }

  function beweegSleep(e) {
    if (!bezig || e.pointerId !== bezig.pointerId) return;
    e.preventDefault();
    beweegNaar(e.clientX, e.clientY);
  }

  function ruimSleepOp() {
    if (hoverRaf) cancelAnimationFrame(hoverRaf);
    hoverRaf = 0;
    hoverPunt = null;
    wisHover();
  }

  // zwevende kopie vliegt naar een schermpunt (midden); geeft belofte terug
  function vliegTerug(z, naarX, naarY, ms) {
    const zweef = z.zweef;
    const doelLinks = naarX - z.breedte / 2;
    const doelBoven = naarY - z.hoogte / 2;
    const van = { left: zweef.style.left, top: zweef.style.top };
    if (!zweef.animate) return Promise.resolve();
    const a = zweef.animate([van, { left: doelLinks + "px", top: doelBoven + "px" }], { duration: ms, easing: "ease-out", fill: "forwards" });
    return a.finished.catch(() => {});
  }

  function annuleerSleep(e) {
    if (!bezig || (e && e.pointerId !== undefined && e.pointerId !== bezig.pointerId)) return;
    terugInBakje(false);
  }

  async function terugInBakje(metFoutEffect) {
    const z = bezig;
    if (!z || z.afgehandeld) return;
    z.afgehandeld = true;
    ruimSleepOp();
    const r = z.kaartje.getBoundingClientRect();
    const m = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    bezig = null;
    await vliegTerug(z, m.x, m.y, 250);
    z.zweef.remove();
    z.kaartje.classList.remove("is-opgepakt");
    if (metFoutEffect && !gesloten) {
      try {
        app.effecten.schud(z.kaartje);
      } catch (err) {
        /* effect is bijzaak */
      }
    }
  }

  function eindeSleep(e) {
    if (!bezig || e.pointerId !== bezig.pointerId) return;
    const z = bezig;
    const aim = z.aim || { x: e.clientX, y: e.clientY - z.offset };
    try {
      z.kaartje.releasePointerCapture(e.pointerId);
    } catch (err) {
      /* al los */
    }
    if (!inKaart(aim.x, aim.y)) {
      // naast de kaart: stil terug, telt niet als fout
      terugInBakje(false);
      return;
    }
    // plekken die al af zijn, zijn op slot: daar telt neerleggen niet
    const treffers = kaart.itemsOnder(aim.x, aim.y).filter((t) => !afgerond.has(t));
    if (!treffers.length) {
      terugInBakje(false);
      return;
    }
    if (toets) return legNeer(z, aim, treffers);
    return beoordeel(z, aim, treffers);
  }

  // ---------- toets: kaartje blijft liggen, geen geluid of effect ----------
  function legNeer(z, aim, treffers) {
    const plek = treffers[0];
    if (!plek) {
      terugInBakje(false);
      return;
    }
    z.afgehandeld = true;
    ruimSleepOp();
    bezig = null;
    const id = z.item.id;
    const punten = treffers.includes(id) ? 1 : 0;
    sessie.antwoord(id, punten, plek);
    afgerond.add(id);
    z.zweef.remove();
    kaart.zetNaam(plek, z.item.naam, { neutraal: true, sleutel: id });
    verwijderKaartje(id);
    werkVoortgangBij();
    vulAan();
    controleerKlaar();
  }

  // ---------- oefenen ----------
  async function beoordeel(z, aim, treffers) {
    const id = z.item.id;
    const goed = treffers.includes(id);
    ruimSleepOp();
    if (goed) {
      z.afgehandeld = true;
      afgerond.add(id);
      sessie.antwoord(id, 1, id);
      const reeks = sessie.reeks;
      app.geluid.plop(reeks);
      if (reeks > 0 && reeks % 5 === 0) naTijd(() => app.geluid.mijlpaal(), 120);
      const kid = kaart.kaartOpPunt(aim.x, aim.y);
      const plekken = kaart.codePlekken(id);
      const plek = plekken.find((p) => p.kaart === kid && p.zichtbaar) || plekken.find((p) => p.zichtbaar) || plekken[0];
      bezig = null;
      verwijderKaartje(id);
      werkVoortgangBij();
      if (plek) {
        try {
          await app.effecten.zweefNaar(z.zweef, plek.x, plek.y);
        } catch (err) {
          /* doorgaan */
        }
      }
      z.zweef.remove();
      if (gesloten) return;
      kaart.zetNaam(id, z.item.naam);
      kaart.markeer(id, "goed");
      if (plek) app.effecten.sterretjes(plek.x, plek.y);
      vulAan();
      controleerKlaar();
      return;
    }

    // fout
    const n = (foutPerId.get(id) || 0) + 1;
    foutPerId.set(id, n);
    if (n === 1) sessie.antwoord(id, 0, treffers[0] || "");
    else if (n === 2) sessie.straf(2);
    if (reeksUi) reeksUi.zet(sessie.reeks);
    app.geluid.fout();
    if (n >= 2) {
      kaart.toon(id);
      kaart.markeer(id, "hint");
    }
    await terugInBakje(true);
  }

  function verwijderKaartje(id) {
    const k = inBakje.get(id);
    inBakje.delete(id);
    if (k) k.remove();
  }

  function controleerKlaar() {
    if (afgerond.size < items.length) return;
    klaar();
  }

  let klaarGemeld = false;
  function klaar() {
    if (klaarGemeld || gesloten) return;
    klaarGemeld = true;
    const ga = () =>
      app.ga("uitslag", {
        opdrachtId,
        opdracht,
        svgTekst,
        modus,
        vorm: "slepen",
        niveau: params.niveau ?? null,
        itemIds,
        resultaat: sessie.resultaat(),
        nieuwRecord: reeksUi ? reeksUi.nieuwRecord() : 0,
      });
    if (toets) {
      ga();
      return;
    }
    try {
      app.effecten.confetti();
    } catch (err) {
      /* bijzaak */
    }
    naTijd(ga, 1200);
  }

  // ---------- inleveren (toets) ----------
  if (inleverKnop) {
    inleverKnop.addEventListener("click", async () => {
      const open = items.filter((i) => !afgerond.has(i.id));
      const tekst = open.length ? `Weet je het zeker? Er zijn nog ${open.length} open` : "Weet je het zeker?";
      const ja = await bevestig(tekst);
      if (!ja || gesloten) return;
      for (const i of open) {
        sessie.antwoord(i.id, 0, "");
        afgerond.add(i.id);
      }
      klaar();
    });
  }

  // ---------- starten ----------
  const bijDraaien = () => vulAan();
  mql.addEventListener("change", bijDraaien);
  werkVoortgangBij();
  vulAan();

  opruimFunctie = () => {
    gesloten = true;
    timers.forEach((t) => clearTimeout(t));
    timers.clear();
    mql.removeEventListener("change", bijDraaien);
    if (hoverRaf) cancelAnimationFrame(hoverRaf);
    if (bezig) bezig.zweef.remove();
    document.querySelectorAll(".sleep-zweef, .bevestig-laag").forEach((n) => n.remove());
    kaart.vernietig();
    container.classList.remove("oef-scherm");
    container.innerHTML = "";
  };
}

export function sluit() {
  if (opruimFunctie) {
    const f = opruimFunctie;
    opruimFunctie = null;
    f();
  }
}
