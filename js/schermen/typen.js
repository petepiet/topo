// typen.js - niveau 3 (oefenen) en toets in de vorm "typen" (ONTWERP 4.8, 4.9, 4.10)
import { maakSessie } from "../sessie.js";
import { beoordeel, verschil } from "../nakijken.js";
import { maakKaart } from "../kaart.js";

let opruim = [];
let gesloten = true;

function zorgCss() {
  if (document.querySelector('link[href*="typen.css"]')) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = new URL("../../css/typen.css", import.meta.url).href;
  document.head.appendChild(l);
}

function el(tag, klasse, tekst) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (tekst != null) e.textContent = tekst;
  return e;
}

function knop(tekst, klasse, onKlik) {
  const b = el("button", klasse, tekst);
  b.type = "button";
  // pointerdown niet laten stelen: het invulveld houdt de focus (en dus het schermtoetsenbord)
  b.addEventListener("pointerdown", (e) => e.preventDefault());
  b.addEventListener("click", onKlik);
  return b;
}

export function open(container, params, app) {
  sluit();
  gesloten = false;
  zorgCss();

  const { opdracht } = params;
  const toets = params.modus === "toets";
  const instellingen = (app.opslag && app.opslag.instellingen()) || {};
  const halvePunten = !!instellingen.halvePunten;
  app.geluid.zetAan(instellingen.geluid !== false);

  const items = params.itemIds.map((id) => opdracht.items.find((i) => i.id === id)).filter(Boolean);
  const sessie = maakSessie({ items, modus: params.modus, vorm: "typen" });

  const timers = new Set();
  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (!gesloten) fn();
    }, ms);
    timers.add(t);
    return t;
  };
  opruim.push(() => {
    timers.forEach(clearTimeout);
    timers.clear();
  });

  // Geluid en effecten alleen bij oefenen; tijdens een toets is alles stil.
  const geluid = (naam, ...a) => {
    if (!toets) app.geluid[naam](...a);
  };

  // ---------- opbouw ----------
  container.innerHTML = "";
  container.classList.add("typen-scherm");
  opruim.push(() => {
    container.classList.remove("typen-scherm", "typen-toetsenbord");
    container.style.removeProperty("--typen-hoogte");
  });
  app.ui.maakKop(container, `${opdracht.titel} – ${toets ? "Toets" : "Niveau 3 – Typen"}`, { terug: () => history.back() });

  const body = el("div", "typen-body");
  const kaartBox = el("div", "typen-kaart");
  const paneel = el("div", "typen-paneel");
  body.append(kaartBox, paneel);
  container.append(body);

  const status = el("div", "typen-status");
  const voortgangBox = el("div", "typen-status-voortgang");
  status.append(voortgangBox);
  const voortgangUI = app.ui.maakVoortgang(voortgangBox);
  let reeksUI = null;
  if (!toets) {
    const reeksBox = el("div", "typen-status-reeks");
    status.append(reeksBox);
    reeksUI = app.ui.maakReeks(reeksBox, { opdrachtId: params.opdrachtId });
    reeksUI.zet(0);
  }

  const vraag = el("p", "typen-vraag");
  const vraagTekst = el("span", null, "Welke naam hoort bij ");
  const codeEl = el("span", "typen-code");
  vraag.append(vraagTekst, codeEl, document.createTextNode("?"));

  const veld = el("input", "typen-veld");
  veld.type = "text";
  veld.setAttribute("autocapitalize", "sentences");
  veld.setAttribute("autocomplete", "off");
  veld.setAttribute("autocorrect", "off");
  veld.setAttribute("spellcheck", "false");
  veld.setAttribute("enterkeyhint", "done");
  veld.setAttribute("aria-label", "Naam");

  const knoppen = el("div", "typen-knoppen");
  const controleerKnop = knop("Controleer", "typen-knop typen-knop-hoofd", () => controleerNu());
  const wisKnop = knop(toets ? "Sla over" : "Weet ik niet", "typen-knop", () => opgeven());
  knoppen.append(controleerKnop, wisKnop);

  const tekens = el("div", "typen-tekens");
  for (const ch of ["ë", "ü", "ô", "é"]) {
    const b = knop(ch, "typen-teken", () => voegIn(ch));
    b.setAttribute("aria-label", `Teken ${ch}`);
    tekens.append(b);
  }

  const feedback = el("div", "typen-feedback");
  feedback.setAttribute("aria-live", "polite");

  if (toets) {
    const inleveren = knop("Inleveren", "typen-knop typen-inleveren", () => inleveren_()); // eslint-disable-line
    status.append(inleveren);
  }
  paneel.append(status, vraag, veld, knoppen, tekens, feedback);

  // ---------- kaart ----------
  const kaart = maakKaart(kaartBox, params.svgTekst, { opdracht });
  opruim.push(() => kaart.vernietig());
  app.ui.maakKaartKnoppen(kaartBox, kaart);

  // ---------- geluid ontgrendelen bij de eerste tik of toets ----------
  const ontgrendel = () => app.geluid.ontgrendel();
  container.addEventListener("pointerdown", ontgrendel, true);
  container.addEventListener("keydown", ontgrendel, true);
  opruim.push(() => {
    container.removeEventListener("pointerdown", ontgrendel, true);
    container.removeEventListener("keydown", ontgrendel, true);
  });

  // ---------- schermtoetsenbord: paneel boven het toetsenbord houden ----------
  const vv = window.visualViewport;
  if (vv) {
    // Open toetsenbord herkennen: op een aanraakscherm, met het invulveld actief,
    // en de zichtbare hoogte veel kleiner dan het scherm.
    const aanraak = matchMedia("(pointer: coarse)").matches;
    let wasOpen = false;
    const pas = () => {
      // de stand van het apparaat zelf: de pagina wordt met toetsenbord "breder dan hoog"
      const staand = screen.orientation ? screen.orientation.type.startsWith("portrait") : screen.height > screen.width;
      const scherm = staand ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
      const open_ = aanraak && document.activeElement === veld && vv.height < scherm * 0.68;
      container.classList.toggle("typen-toetsenbord", open_);
      if (open_) {
        document.documentElement.style.setProperty("--app-hoogte", vv.height + "px");
        window.scrollTo(0, 0);
      } else {
        document.documentElement.style.removeProperty("--app-hoogte");
      }
      if (open_ !== wasOpen) {
        wasOpen = open_;
        // na het verspringen van de indeling: kaart op de gevraagde plek zetten
        later(() => {
          if (!huidig) return;
          if (open_) kaart.toon(huidig.id, { zoom: 2.5 });
          else if (!inUitsnede) kaart.passend();
          veld.scrollIntoView({ block: "nearest" });
        }, 120);
      }
    };
    veld.addEventListener("focus", () => later(pas, 350));
    veld.addEventListener("blur", () => later(pas, 350));
    opruim.push(() => document.documentElement.style.removeProperty("--app-hoogte"));
    vv.addEventListener("resize", pas);
    vv.addEventListener("scroll", pas);
    opruim.push(() => {
      vv.removeEventListener("resize", pas);
      vv.removeEventListener("scroll", pas);
    });
    pas();
  }

  // ---------- toestand ----------
  let huidig = null;
  let wacht = null; // timer tijdens "Het is: ..."
  let feedbackTimer = null;
  let inUitsnede = false;

  function zetFeedback(opbouw, klasse, ms) {
    clearTimeout(feedbackTimer);
    feedback.className = "typen-feedback" + (klasse ? " " + klasse : "");
    feedback.textContent = "";
    if (opbouw) opbouw(feedback);
    if (ms) {
      feedbackTimer = later(() => {
        feedback.textContent = "";
        feedback.className = "typen-feedback";
      }, ms);
    }
  }

  function juisteNaam(prefix, naam, klasse) {
    return (f) => {
      f.append(document.createTextNode(prefix));
      const s = el("strong", "typen-juist", naam);
      f.append(s);
    };
  }

  function zetCode(item) {
    const stijl = (opdracht.codestijlen || {})[item.stijl] || {};
    codeEl.textContent = item.code;
    codeEl.style.color = stijl.kleur || "";
    codeEl.style.fontWeight = stijl.vet ? "700" : "400";
    codeEl.style.fontStyle = stijl.schuin ? "italic" : "normal";
  }

  function toonKaartVoorItem(item) {
    const alleenUitsnede = item.kaarten.length === 1 && item.kaarten[0] === "belgie";
    const smal = kaartBox.clientWidth < 600;
    if (smal && alleenUitsnede) {
      kaart.naarUitsnede("belgie");
      inUitsnede = true;
    } else if (inUitsnede) {
      kaart.passend();
      inUitsnede = false;
    }
  }

  function updateVoortgang() {
    const v = sessie.voortgang();
    voortgangUI.zet(v.gedaan, v.totaal);
  }

  function toonVolgende() {
    if (huidig) kaart.wisMarkering(huidig.id);
    huidig = sessie.volgende();
    if (!huidig) {
      klaar();
      return;
    }
    zetCode(huidig);
    toonKaartVoorItem(huidig);
    if (container.classList.contains("typen-toetsenbord")) kaart.toon(huidig.id, { zoom: 2.5 });
    kaart.markeer(huidig.id, "focus");
    veld.value = "";
    veld.readOnly = false;
    veld.focus({ preventScroll: true });
  }

  function doorgaan() {
    clearTimeout(wacht);
    wacht = null;
    veld.readOnly = false;
    veld.classList.remove("typen-veld-verbeterd");
    zetFeedback(null);
    toonVolgende();
  }

  function voegIn(ch) {
    if (veld.readOnly || veld.disabled) return;
    veld.focus({ preventScroll: true });
    const s = veld.selectionStart ?? veld.value.length;
    const e = veld.selectionEnd ?? veld.value.length;
    veld.setRangeText(ch, s, e, "end");
  }

  function controleerNu() {
    if (!huidig) return;
    if (wacht) {
      doorgaan(); // Enter tijdens "Het is: ..." slaat het wachten over
      return;
    }
    const invoer = veld.value;
    if (!invoer.trim()) {
      veld.focus({ preventScroll: true });
      return;
    }
    const uitslag = beoordeel(invoer, huidig, { modus: toets ? "toets" : "oefen", halvePunten });
    verwerk(uitslag.punten, invoer.trim(), uitslag);
  }

  function opgeven() {
    if (!huidig) return;
    if (wacht) {
      doorgaan();
      return;
    }
    if (!toets) sessie.straf(2); // samen met de fout in verwerk: "Weet ik niet" kost 4
    verwerk(0, "");
  }

  function verwerk(punten, tekst, uitslag = null) {
    const item = huidig;
    sessie.antwoord(item.id, punten, tekst);
    updateVoortgang();

    if (toets) {
      if (tekst) kaart.zetNaam(item.id, tekst, { neutraal: true });
      toonVolgende();
      return;
    }
    if (punten === 1 && uitslag && uitslag.soort !== "goed") return bijnaGoed(item, tekst, uitslag);
    if (punten === 1) return goed(item, tekst);
    if (punten === 0.5) return bijna(item);
    return fout(item);
  }

  function pilEnSterren(item, vanRect, tekst) {
    const plekken = kaart.codePlekken(item.id);
    if (!plekken.length) {
      kaart.zetNaam(item.id, item.naam);
      return;
    }
    const doel = plekken[0];
    app.effecten.vlieg(tekst, vanRect, doel.x, doel.y).then(() => {
      if (gesloten) return;
      kaart.zetNaam(item.id, item.naam);
      app.effecten.sterretjes(doel.x, doel.y);
    });
  }

  function goed(item, tekst) {
    const r = sessie.reeks;
    reeksUI.zet(r);
    geluid("ding", r);
    if (r > 0 && r % 5 === 0) later(() => geluid("mijlpaal"), 120);
    zetFeedback(null);
    pilEnSterren(item, veld.getBoundingClientRect(), tekst);
    toonVolgende();
  }

  function bijna(item) {
    geluid("ding", 0); // ding zonder reekshoogte
    zetFeedback(juisteNaam("Bijna! Het is ", item.naam), "typen-feedback-bijna", 2500);
    pilEnSterren(item, veld.getBoundingClientRect(), veld.value.trim());
    toonVolgende();
  }

  const TIPS = {
    hoofdletter: "Let op de hoofdletter!",
    accent: "Let op de puntjes of het streepje boven de letter!",
    tikfout: "Let op de spelling!",
  };

  // Welke tip past: hoofdletter, puntjes/accent, spelling (of een combinatie).
  function tipVoor(tekst, uitslag, letters) {
    const kaal = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const tips = [];
    const gemarkeerd = letters.filter((l) => l.anders).map((l) => l.teken);
    const eerste = Array.from(tekst)[0] || "";
    const juistEerste = Array.from(uitslag.juist)[0] || "";
    const hoofdletter =
      uitslag.soort === "hoofdletter" ||
      (eerste !== juistEerste && kaal(eerste).toLowerCase() === kaal(juistEerste).toLowerCase()) ||
      gemarkeerd.some((t) => t !== t.toLowerCase() && Array.from(tekst).includes(t.toLowerCase()));
    const accent = gemarkeerd.some((t) => kaal(t) !== t);
    if (hoofdletter) tips.push("met een hoofdletter");
    if (accent) tips.push("let op de puntjes of het streepje boven de letter");
    if (uitslag.soort === "tikfout") tips.push("let op de spelling");
    if (!tips.length) return TIPS[uitslag.soort] || "";
    const zin = tips.join(", en ");
    return zin.charAt(0).toUpperCase() + zin.slice(1) + "!";
  }

  // Goed gerekend, maar de leerling ziet groot hoe het precies moet.
  function bijnaGoed(item, tekst, uitslag) {
    const r = sessie.reeks;
    reeksUI.zet(r);
    geluid("ding", r);
    if (r > 0 && r % 5 === 0) later(() => geluid("mijlpaal"), 120);
    veld.value = uitslag.juist; // verbeterd in het veld zelf
    veld.readOnly = true;
    veld.classList.add("typen-veld-verbeterd");
    zetFeedback((f) => {
      const letters = verschil(tekst, uitslag.juist);
      f.append(el("div", "typen-verbeter-kop", "Goed! " + tipVoor(tekst, uitslag, letters)));
      const naam = el("div", "typen-verbeter-naam");
      for (const { teken, anders } of letters) {
        naam.append(anders ? el("mark", "typen-verbeter-letter", teken) : document.createTextNode(teken));
      }
      f.append(naam);
      f.append(el("div", "typen-verbeter-jij", "Jij typte: " + tekst));
    }, "typen-feedback-verbeter");
    pilEnSterren(item, veld.getBoundingClientRect(), uitslag.juist);
    wacht = later(doorgaan, 3000);
  }

  function fout(item) {
    reeksUI.zet(sessie.reeks);
    geluid("fout");
    app.effecten.schud(veld);
    veld.readOnly = true;
    zetFeedback(juisteNaam("Het is: ", item.naam));
    wacht = later(doorgaan, 2000);
  }

  // ---------- einde ----------
  function gaUitslag() {
    app.ga("uitslag", {
      opdrachtId: params.opdrachtId,
      opdracht,
      svgTekst: params.svgTekst,
      modus: params.modus,
      vorm: "typen",
      niveau: params.niveau ?? (toets ? null : 3),
      itemIds: params.itemIds,
      resultaat: sessie.resultaat(),
      nieuwRecord: reeksUI ? reeksUI.nieuwRecord() : 0,
    });
  }

  function klaar() {
    kaart.wisMarkering();
    veld.disabled = true;
    controleerKnop.disabled = true;
    wisKnop.disabled = true;
    if (toets) {
      gaUitslag();
      return;
    }
    app.geluid.jingle();
    app.effecten.confetti();
    later(gaUitslag, 1000);
  }

  function inleveren_() {
    const v = sessie.voortgang();
    const open_ = v.totaal - v.gedaan;
    if (open_ <= 0) {
      gaUitslag();
      return;
    }
    const modal = el("div", "typen-modal");
    const doos = el("div", "typen-modal-doos");
    doos.setAttribute("role", "dialog");
    doos.append(el("p", null, `Weet je het zeker? Er zijn nog ${open_} open.`));
    const rij = el("div", "typen-modal-knoppen");
    rij.append(
      knop("Ja, inleveren", "typen-knop typen-knop-hoofd", () => gaUitslag()),
      knop("Doorgaan", "typen-knop", () => {
        modal.remove();
        veld.focus({ preventScroll: true });
      })
    );
    doos.append(rij);
    modal.append(doos);
    container.append(modal);
  }

  // ---------- toetsenbord ----------
  veld.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      controleerNu();
    }
  });

  updateVoortgang();
  toonVolgende();
}

export function sluit() {
  gesloten = true;
  const lijst = opruim;
  opruim = [];
  for (const fn of lijst.reverse()) {
    try {
      fn();
    } catch (e) {
      /* opruimen mag nooit stoppen */
    }
  }
}
