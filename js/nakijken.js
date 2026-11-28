// nakijken.js - typen nakijken, cijfer en sterren (ONTWERP 6.1 - 6.3)
// Geen DOM nodig: werkt ook in Node (tests).

/** Invoer opschonen: NFC, spaties, aanhalingstekens gelijk. */
export function schoon(invoer) {
  return String(invoer ?? "")
    .normalize("NFC")
    .replace(/[‘’‚‛ʼ′]/g, "'")
    .replace(/[“”„‟″]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/** Damerau-Levenshtein (optimal string alignment): omwisselen van buurletters telt als 1. */
export function afstand(a, b) {
  const A = Array.from(a);
  const B = Array.from(b);
  const n = A.length;
  const m = B.length;
  if (!n) return m;
  if (!m) return n;
  const d = [];
  for (let i = 0; i <= n; i++) {
    d.push(new Array(m + 1).fill(0));
    d[i][0] = i;
  }
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const kost = A[i - 1] === B[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + kost);
      if (i > 1 && j > 1 && A[i - 1] === B[j - 2] && A[i - 2] === B[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[n][m];
}

/** 1 = goed, 0.5 = half goed (alleen met instelling), 0 = fout. */
export function controleer(invoer, item, { halvePunten = false } = {}) {
  const gegeven = schoon(invoer);
  if (!gegeven) return 0;
  const lijst = (item.antwoorden && item.antwoorden.length ? item.antwoorden : [item.naam]).map(schoon);
  if (lijst.includes(gegeven)) return 1;
  if (halvePunten) {
    for (const juist of lijst) {
      if (Array.from(juist).length >= 4 && afstand(gegeven, juist) === 1) return 0.5;
    }
  }
  return 0;
}

/** cijfer = 1 + 9 x goed / totaal, op een decimaal. */
export function cijfer(goed, totaal) {
  if (!totaal) return 1;
  return Math.round((1 + 9 * (goed / totaal)) * 10) / 10;
}

/** 8.2 -> "8,2"; 10 -> "10,0" */
export function cijferTekst(c) {
  return (Math.round(c * 10) / 10).toFixed(1).replace(".", ",");
}

/** score 0..1. 60% = 1 ster, 80% = 2, 100% = 3. Alleen met alle Cito-groepen. */
export function sterren(score, alleCitoGroepen) {
  if (!alleCitoGroepen) return 0;
  const e = 1e-9;
  if (score >= 1 - e) return 3;
  if (score >= 0.8 - e) return 2;
  if (score >= 0.6 - e) return 1;
  return 0;
}

/** Zonder accenten en hoofdletters, om "bijna goed" te herkennen. */
function plat(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Hoeveel tikfouten mogen bij een naam van deze lengte (zonder hoofdletters/accenten). */
function toegestaneFouten(lengte) {
  if (lengte >= 9) return 2;
  if (lengte >= 4) return 1;
  return 0;
}

/**
 * Uitgebreid nakijken voor het typscherm.
 * soort: "goed" | "hoofdletter" (alleen hoofd/kleine letters anders) | "accent" (alleen ë/ô/é anders)
 *        | "tikfout" (klein typfoutje) | "fout".
 * punten: in oefenen telt bijna goed als goed (1); in een toets 0.5 (met halvePunten) of 0.
 * juist: de goede schrijfwijze die het dichtst bij de invoer ligt.
 */
export function beoordeel(invoer, item, { modus = "oefen", halvePunten = false } = {}) {
  const gegeven = schoon(invoer);
  const lijst = (item.antwoorden && item.antwoorden.length ? item.antwoorden : [item.naam]).map(schoon);
  if (!gegeven) return { punten: 0, soort: "fout", juist: schoon(item.naam) };
  if (lijst.includes(gegeven)) return { punten: 1, soort: "goed", juist: gegeven };

  let beste = null;
  for (const juist of lijst) {
    let soort = null;
    if (juist.toLowerCase() === gegeven.toLowerCase()) soort = "hoofdletter";
    else if (plat(juist) === plat(gegeven)) soort = "accent";
    else if (afstand(plat(gegeven), plat(juist)) <= toegestaneFouten(Array.from(plat(juist)).length)) soort = "tikfout";
    if (soort) {
      const rang = { hoofdletter: 0, accent: 1, tikfout: 2 }[soort];
      if (!beste || rang < beste.rang) beste = { soort, juist, rang };
    }
  }
  if (!beste) {
    const juist = lijst.slice().sort((a, b) => afstand(gegeven, a) - afstand(gegeven, b))[0];
    return { punten: 0, soort: "fout", juist };
  }
  const punten = modus === "toets" ? (halvePunten ? 0.5 : 0) : 1;
  return { punten, soort: beste.soort, juist: beste.juist };
}

/**
 * Welke letters van `juist` anders zijn dan wat er getypt is.
 * Geeft [{ teken, anders }] terug, in de volgorde van `juist`.
 */
export function verschil(gegeven, juist) {
  const A = Array.from(schoon(gegeven));
  const B = Array.from(juist);
  const n = A.length;
  const m = B.length;
  const d = [];
  for (let i = 0; i <= n; i++) {
    d.push(new Array(m + 1).fill(0));
    d[i][0] = i;
  }
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const kost = A[i - 1] === B[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + kost);
    }
  }
  const anders = new Array(m).fill(true);
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    if (A[i - 1] === B[j - 1] && d[i][j] === d[i - 1][j - 1]) {
      anders[j - 1] = false;
      i--;
      j--;
    } else if (d[i][j] === d[i - 1][j - 1] + 1) {
      i--;
      j--;
    } else if (d[i][j] === d[i][j - 1] + 1) {
      j--;
    } else {
      i--;
    }
  }
  return B.map((teken, k) => ({ teken, anders: anders[k] }));
}
