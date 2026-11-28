// NEP-kaart voor het testen van typen.js (alleen in tests/, niet in js/).
export function maakKaart(container, svgTekst, { opdracht }) {
  container.insertAdjacentHTML("beforeend", svgTekst);
  const svg = container.querySelector("svg");
  svg.style.cssText = "width:100%;height:100%;display:block;background:#a8bdc9";
  const log = (window.__kaartLog = window.__kaartLog || []);
  const k = {
    svg,
    markeer(id, soort) { log.push(["markeer", id, soort]); svg.querySelectorAll(`[data-item="${id}"]`).forEach((e) => e.classList.add("is-" + soort)); },
    wisMarkering(id) { log.push(["wis", id || "*"]); svg.querySelectorAll(".is-focus").forEach((e) => e.classList.remove("is-focus")); },
    zetNaam(id, tekst, o = {}) {
      log.push(["naam", id, tekst, !!o.neutraal]);
      svg.querySelectorAll(`text[data-item="${id}"]`).forEach((t) => {
        const p = document.createElementNS("http://www.w3.org/2000/svg", "text");
        p.setAttribute("x", t.getAttribute("x")); p.setAttribute("y", +t.getAttribute("y") + 18);
        p.setAttribute("class", "pil" + (o.neutraal ? " neutraal" : "")); p.setAttribute("font-size", "13"); p.setAttribute("fill", o.neutraal ? "#777" : "#000");
        p.textContent = tekst; svg.appendChild(p);
      });
    },
    wisNamen() { svg.querySelectorAll(".pil").forEach((e) => e.remove()); },
    codePlekken(id) {
      return [...svg.querySelectorAll(`text[data-item="${id}"][data-rol="code"]`)].map((t) => {
        const r = t.getBoundingClientRect();
        return { kaart: "hoofd", x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
    },
    toon() {}, zoom() {}, passend() { log.push(["passend"]); }, naarUitsnede(n) { log.push(["uitsnede", n]); },
    toonRaakvlakken() {}, itemsOnder() { return []; }, vernietig() { log.push(["vernietig"]); svg.remove(); },
  };
  return k;
}
