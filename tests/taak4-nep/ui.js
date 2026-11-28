// NEP-ui (alleen testen)
export function maakVoortgang(c) { const t = document.createElement("div"); t.id = "nep-voortgang"; c.append(t); return { zet(g, n) { t.textContent = `${g} van ${n}`; } }; }
export function maakReeks(c) { const t = document.createElement("div"); t.id = "nep-reeks"; c.append(t); return { zet(n) { t.textContent = "Reeks " + n; } }; }
export function maakKop(c, titel) { const h = document.createElement("header"); h.style.cssText = "background:#2c74b3;color:#fff;padding:12px;font-weight:700"; h.textContent = titel; c.append(h); return h; }
export function maakKaartKnoppen() {}
