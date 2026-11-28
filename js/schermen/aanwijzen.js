// aanwijzen.js - niveau 2: de juiste plek op de kaart aantikken (ONTWERP.md 4.7, 4.9, 4.10)
import { maakKaart, bevestig } from "../kaart.js";
import { maakSessie } from "../sessie.js";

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
  const groepPerId = new Map((opdracht.groepen || []).map((g) => [g.id, g]));
  const sessie = maakSessie({ items, modus, vorm: "aanwijzen" });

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
  app.ui.maakKop(container, toets ? "Toets - Aanwijzen" : (opdracht.titel || "Topo") + " - Aanwijzen", {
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

  const opdrachtDoos = document.createElement("div");
  opdrachtDoos.className = "aanwijzen-opdracht";
  opdrachtDoos.innerHTML = `<div class="aanwijzen-label">Wijs aan:</div><div class="aanwijzen-naam"></div><div class="aanwijzen-groep"></div>`;
  paneel.appendChild(opdrachtDoos);
  const naamEl = opdrachtDoos.querySelector(".aanwijzen-naam");
  const groepEl = opdrachtDoos.querySelector(".aanwijzen-groep");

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

  const knoppen = document.createElement("div");
  knoppen.className = "aanwijzen-knoppen";
  paneel.appendChild(knoppen);
  const wetNiet = document.createElement("button");
  wetNiet.type = "button";
  wetNiet.className = "oef-knop";
  wetNiet.textContent = toets ? "Sla over" : "Weet ik niet";
  knoppen.appendChild(wetNiet);

  const kaart = maakKaart(kaartVlak, svgTekst, { opdracht });
  app.ui.maakKaartKnoppen(kaartVlak, kaart);

  // ---------- toestand ----------
  let huidig = null; // item dat nu gevraagd wordt
  let pogingen = 0; // foute pogingen bij het huidige item
  let wacht = false; // tussen twee vragen: tikken telt niet
  const afgerond = new Set();
  const gezien = new Set(); // al een (fout) antwoord aan de sessie doorgegeven

  function werkVoortgangBij() {
    const v = sessie.voortgang();
    voortgang.zet(v.gedaan, v.totaal);
    if (reeksUi) reeksUi.zet(sessie.reeks);
  }

  function volgendeItem() {
    for (let poging = 0; poging < 60; poging++) {
      let it = sessie.volgende();
      if (!it) break;
      if (typeof it === "string") it = itemPerId.get(it);
      if (!it || afgerond.has(it.id)) continue;
      return it;
    }
    const rest = items.filter((i) => !afgerond.has(i.id));
    return rest.length && !toets ? rest[0] : null;
  }

  function toonVolgende() {
    wacht = false;
    kaart.wisMarkering();
    const it = volgendeItem();
    if (!it) {
      huidig = null;
      wacht = true;
      klaar();
      return;
    }
    huidig = it;
    pogingen = 0;
    naamEl.textContent = it.naam;
    const g = groepPerId.get(it.groep);
    groepEl.textContent = GROEP_ENKELVOUD[it.groep] || (g ? g.naam : "");
    werkVoortgangBij();
  }

  // ---------- tikken ----------
  function bijTik(e) {
    if (gesloten || wacht || !huidig) return;
    try {
      app.geluid.ontgrendel();
    } catch (err) {
      /* geen geluid is geen ramp */
    }
    const { items: treffers, clientX, clientY } = e.detail;
    const id = huidig.id;
    const goed = treffers.includes(id);

    if (toets) {
      wacht = true;
      const eerste = treffers[0] || "";
      sessie.antwoord(id, goed ? 1 : 0, eerste);
      afgerond.add(id);
      kaart.zetPunt(clientX, clientY);
      werkVoortgangBij();
      toonVolgende();
      return;
    }

    if (goed) {
      wacht = true;
      afgerond.add(id);
      sessie.antwoord(id, 1, id);
      const reeks = sessie.reeks;
      app.geluid.ding(reeks);
      if (reeks > 0 && reeks % 5 === 0) naTijd(() => app.geluid.mijlpaal(), 150);
      kaart.markeer(id, "goed");
      kaart.zetNaam(id, huidig.naam);
      app.effecten.sterretjes(clientX, clientY);
      werkVoortgangBij();
      naTijd(toonVolgende, 700);
      return;
    }

    // fout
    pogingen++;
    if (pogingen === 1) {
      // elke keer melden: de sessie zet het item dan opnieuw in de wachtrij
      sessie.antwoord(id, 0, treffers[0] || "");
    } else if (pogingen === 2) {
      sessie.straf(2); // tweede fout op dezelfde vraag
    }
    if (reeksUi) reeksUi.zet(sessie.reeks);
    app.geluid.fout();
    if (treffers[0]) kaart.markeer(treffers[0], "fout");
    app.effecten.schud(paneel);
    if (pogingen >= 2) {
      wacht = true;
      kaart.toon(id);
      kaart.markeer(id, "hint");
      naTijd(toonVolgende, 1500);
    }
  }

  kaart.svg.addEventListener("kaart-tik", bijTik);

  // ---------- Weet ik niet / Sla over ----------
  wetNiet.addEventListener("click", () => {
    if (gesloten || wacht || !huidig) return;
    const id = huidig.id;
    if (toets) {
      wacht = true;
      sessie.antwoord(id, 0, "");
      afgerond.add(id);
      werkVoortgangBij();
      toonVolgende();
      return;
    }
    wacht = true;
    sessie.antwoord(id, 0, ""); // elke keer melden, anders komt het item niet terug in de wachtrij
    sessie.straf(2); // samen met de fout hierboven: "Weet ik niet" kost 4
    if (reeksUi) reeksUi.zet(sessie.reeks);
    kaart.toon(id);
    kaart.markeer(id, "hint");
    naTijd(toonVolgende, 1500);
  });

  // ---------- klaar ----------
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
        vorm: "aanwijzen",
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

  toonVolgende();

  opruimFunctie = () => {
    gesloten = true;
    timers.forEach((t) => clearTimeout(t));
    timers.clear();
    kaart.svg.removeEventListener("kaart-tik", bijTik);
    document.querySelectorAll(".bevestig-laag").forEach((n) => n.remove());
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
