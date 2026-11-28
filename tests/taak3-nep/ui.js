// NEP ui (taak 2 maakt de echte), alleen voor tests van taak 3
export function maakKop(container, titel, { terug } = {}) {
  const k = document.createElement("header");
  k.className = "nep-kop";
  const b = document.createElement("button");
  b.textContent = "←";
  b.className = "nep-terug";
  b.addEventListener("click", () => terug && terug());
  const t = document.createElement("span");
  t.textContent = titel;
  k.append(b, t);
  container.appendChild(k);
  return k;
}
export function maakVoortgang(container) {
  const wrap = document.createElement("div");
  wrap.style.cssText = "display:flex;align-items:center;gap:8px";
  wrap.innerHTML = '<div style="flex:1;height:10px;background:#ddd;border-radius:5px"><div class="nep-balk" style="height:10px;width:0;background:#2c74b3;border-radius:5px;transition:width .3s"></div></div><span class="nep-voortgang-tekst"></span>';
  container.appendChild(wrap);
  return { zet(gedaan, totaal) { wrap.querySelector(".nep-balk").style.width = (totaal ? (100 * gedaan) / totaal : 0) + "%"; wrap.querySelector(".nep-voortgang-tekst").textContent = `${gedaan} van ${totaal}`; } };
}
export function maakReeks(container) {
  const r = document.createElement("div");
  r.className = "nep-reeks";
  r.style.cssText = "padding:6px 12px;border-radius:20px;background:#eee;font-weight:700;white-space:nowrap";
  container.appendChild(r);
  return { zet(n) { r.textContent = "Reeks " + n; } };
}
export function maakKaartKnoppen(container, kaart) {
  const d = document.createElement("div");
  d.className = "nep-kaartknoppen";
  d.style.cssText = "position:absolute;right:8px;bottom:8px;display:flex;flex-direction:column;gap:8px;z-index:5";
  for (const [t, f] of [["+", () => kaart.zoom(1.5)], ["−", () => kaart.zoom(1 / 1.5)], ["Passend", () => kaart.passend()], ["België", () => kaart.naarUitsnede("belgie")]]) {
    const b = document.createElement("button");
    b.textContent = t;
    b.style.cssText = "min-width:48px;min-height:48px;font:700 16px Arial;border-radius:10px;border:2px solid #c9d3da;background:#fff;touch-action:manipulation";
    b.addEventListener("click", f);
    d.appendChild(b);
  }
  container.appendChild(d);
  return d;
}
