// Hulpscript: maakt opdrachten/<id>/kaart.svg uit Natural Earth-data en opdracht.json.
// Gebruik: node maak-kaart.mjs west-europa     (zie LEESMIJ.md)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { geoConicConformal, geoPath } from 'd3-geo';
import { line, curveCatmullRom, curveCatmullRomClosed } from 'd3-shape';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HIER, '..', '..');
const DATA = path.join(HIER, 'data');
const TMP = path.join(DATA, 'tmp');
const stijl = JSON.parse(fs.readFileSync(path.join(HIER, 'stijl.json'), 'utf8'));
const K = stijl.kleuren, D = stijl.dikte;

// ---------------------------------------------------------------- instellingen die je kunt bijstellen
const W = 1000, H = 1400;
const HOOFD = {
  parallels: [44, 58], rotate: [-2.5, 0],
  // vier punten waarop de kaart wordt "gepast": links, rechts, boven, onder
  punten: [[-11, 51], [15.7, 51], [2.5, 61], [2.5, 38.8]],
  kader: [[0, 0], [W, H]],
  verschuif: [33, -22],           // fijn bijstellen na het passen (SVG-eenheden), gemeten aan de foto
  bbox: [-25, 30, 35, 70], simplify: '15%',
};
const BELGIE = {
  parallels: [49.5, 51.5], rotate: [-4.5, 0],
  punten: [[2.4, 49.35], [6.5, 51.55]],
  kader: [[18, 1058], [362, 1392]],           // waarbinnen de twee punten worden gepast (alleen als er geen anker is)
  // anker: schaal in SVG-eenheden per km, en waar Brussel op de uitsnede ligt (gemeten aan de foto)
  eenhedenPerKm: 1.288, anker: [[4.35, 50.85], [154, 1155]],
  bbox: [0, 47.5, 9, 53], simplify: '60%',
  frame: 'M0,1035 L240,1035 L360,1155 L360,1400 L0,1400 Z',
};
// De lijn loopt onder het land door (net als op de foto: boven Noord-Ierland is hij niet te zien).
const VK_LIJN = [[-7.05,50.2],[-6.8,50.6],[-6.5,51.1],[-6.2,51.55],[-5.95,51.95],[-5.8,52.5],[-5.75,53],[-5.8,53.45],[-6,53.8],[-6.25,54.05],[-6.45,54.35],[-6.7,54.95],[-6.75,55.3],[-7,55.4],[-7.3,55.7],[-7.65,56.2],[-8.15,56.85],[-8.5,57.4],[-8.35,58.2],[-7.95,58.75],[-7,59.4],[-6.25,59.85],[-5.25,60.35],[-3.95,60.75],[-2.4,61.05],[-0.7,61.05],[0.45,60.75],[0.75,60],[0.6,59.15],[0.55,58.5],[0.35,57.85],[0.15,57.15],[0.15,56.35],[0.6,55.65],[1.2,54.85],[1.6,54.15],[1.9,53.45],[2.1,53],[2.1,52.55],[1.95,51.9],[1.85,51.5],[1.55,51.1],[1,50.8],[0.15,50.6],[-0.75,50.45],[-1.95,50.25],[-2.8,50.05],[-3.7,49.9],[-4.7,49.65],[-5.4,49.55],[-6.1,49.6],[-6.75,49.7],[-7.05,49.9]];
const DECO_HOOFD = ['Elbe', 'Loire', 'Garonne', 'Main', 'Moselle', 'Danube'];
const DECO_BELGIE = ['Moselle', 'Rhine', 'Ems'];
// kleurklasse per map unit (SU_A3), per kaart
const KLEUR_HOOFD = { IRL: 'ierland', ENG: 'vk', SCT: 'vk', WLS: 'vk', NIR: 'noord-ierland', NLX: 'nederland',
  BFR: 'belgie', BWR: 'belgie', BCR: 'belgie', LUX: 'luxemburg', DEU: 'duitsland', FXX: 'frankrijk' };
const KLEUR_BELGIE = { BFR: 'belgie', BWR: 'belgie', BCR: 'belgie' };

// ---------------------------------------------------------------- hulpfuncties
const log = (...a) => console.log(...a);
const schoon = (s) => (typeof s === 'string' ? s.replace(/\0/g, '').trim() : s);
const r1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// d3-geo wil buitenringen met de klok mee (in lengte/breedte); mapshaper levert het andersom. Daarom herordenen.
const oppervlak = (ring) => { let a = 0; for (let i = 0, n = ring.length - 1; i < n; i++) a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]; return a / 2; };
function rewind(geom) {
  if (!geom) return geom;
  const fixPoly = (rings) => rings.map((r, i) => ((oppervlak(r) < 0) === (i === 0) ? r : r.slice().reverse()));
  if (geom.type === 'Polygon') geom.coordinates = fixPoly(geom.coordinates);
  else if (geom.type === 'MultiPolygon') geom.coordinates = geom.coordinates.map(fixPoly);
  else if (geom.type === 'GeometryCollection') geom.geometries.forEach(rewind);
  return geom;
}
const rd = (f) => {
  if (!fs.existsSync(f)) return { type: 'FeatureCollection', features: [] };
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (j.features) j.features.forEach((x) => rewind(x.geometry)); else rewind(j);
  return j;
};

function ms(args) {
  const bin = path.join(HIER, 'node_modules', '.bin', 'mapshaper');
  execFileSync(bin, args, { stdio: ['ignore', 'ignore', 'inherit'], maxBuffer: 1 << 28 });
}

const BRONNEN = {
  'ne_10m_admin_0_map_units': 'cultural', 'ne_10m_admin_1_states_provinces': 'cultural',
  'ne_10m_rivers_lake_centerlines': 'physical', 'ne_10m_lakes': 'physical',
};
async function downloaden() {
  fs.mkdirSync(DATA, { recursive: true });
  for (const [naam, soort] of Object.entries(BRONNEN)) {
    const map = path.join(DATA, 'raw', naam);
    if (fs.existsSync(path.join(map, naam + '.shp'))) continue;
    const zip = path.join(DATA, naam + '.zip');
    if (!fs.existsSync(zip)) {
      const urls = [
        `https://naciscdn.org/naturalearth/10m/${soort}/${naam}.zip`,
        `https://naturalearth.s3.amazonaws.com/10m_${soort}/${naam}.zip`,
      ];
      let gelukt = false;
      for (const u of urls) {
        try {
          log('downloaden', u);
          const res = await fetch(u);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          fs.writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
          gelukt = true; break;
        } catch (e) { log('  mislukt:', e.message); }
      }
      if (!gelukt) throw new Error('Kon ' + naam + ' niet downloaden');
    }
    fs.mkdirSync(map, { recursive: true });
    try { execFileSync('unzip', ['-oq', zip, '-d', map]); }
    catch { execFileSync('python3', ['-m', 'zipfile', '-e', zip, map]); }
  }
}

const shp = (naam) => path.join(DATA, 'raw', naam, naam + '.shp');

// Voorbewerken: per kaart een eigen set geojson-bestanden in data/tmp/
function voorbewerken(k, cfg) {
  fs.mkdirSync(TMP, { recursive: true });
  for (const x of fs.readdirSync(TMP)) if (x.startsWith(k + '-')) fs.unlinkSync(path.join(TMP, x));
  const bb = 'bbox=' + cfg.bbox.join(',');
  const f = (n) => path.join(TMP, `${k}-${n}.json`);
  const uit = (o) => ['-o', o, 'format=geojson', 'precision=0.0001'];
  // landen: eerst vereenvoudigen (gedeelde grenzen blijven kloppen), dan afgeleiden maken
  ms([shp('ne_10m_admin_0_map_units'), '-filter-fields', 'SU_A3,ADM0_A3', '-clip', bb,
      '-simplify', cfg.simplify, 'keep-shapes', ...uit(f('eenheden'))]);
  ms([f('eenheden'), '-dissolve', ...uit(f('land'))]);
  ms([f('eenheden'), '-dissolve', 'ADM0_A3', '-innerlines', ...uit(f('landsgrenzen'))]);
  ms([f('eenheden'), '-filter', '"ENG,SCT,WLS".indexOf(SU_A3) > -1', '-innerlines', ...uit(f('vk-regiogrenzen'))]);
  ms([f('eenheden'), '-filter', '"BFR,BWR".indexOf(SU_A3) > -1', '-innerlines', ...uit(f('be-taalgrens'))]);
  ms([shp('ne_10m_rivers_lake_centerlines'), '-filter-fields', 'name_en,featurecla', '-clip', bb,
      '-simplify', cfg.simplify, ...uit(f('rivieren'))]);
  ms([shp('ne_10m_lakes'), '-filter-fields', 'scalerank', '-clip', bb,
      '-simplify', cfg.simplify, 'keep-shapes', ...uit(f('meren'))]);
  if (k === 'hoofd') {
    ms([shp('ne_10m_admin_1_states_provinces'), '-filter', 'adm0_a3 == "FRA"', '-filter-fields', 'region', '-clip', bb,
        '-simplify', cfg.simplify, 'keep-shapes', ...uit(f('admin1'))]);
  }
}

function maakProjectie(cfg, clip) {
  const p = geoConicConformal().parallels(cfg.parallels).rotate(cfg.rotate);
  if (cfg.anker) {
    p.scale(cfg.eenhedenPerKm * 6371).translate([0, 0]);
    const [x0, y0] = p(cfg.anker[0]);
    p.translate([cfg.anker[1][0] - x0, cfg.anker[1][1] - y0]);
  } else {
    p.fitExtent(cfg.kader, { type: 'MultiPoint', coordinates: cfg.punten });
    if (cfg.verschuif) { const t = p.translate(); p.translate([t[0] + cfg.verschuif[0], t[1] + cfg.verschuif[1]]); }
  }
  p.clipExtent(clip);
  return p;
}

// ---------------------------------------------------------------- een kaart (hoofd of belgie) tekenen
function tekenKaart(k, cfg, opdracht, corr) {
  const isHoofd = k === 'hoofd';
  const clip = isHoofd ? [[-40, -40], [W + 40, H + 40]] : [[-10, 1020], [395, H + 10]];
  const proj = maakProjectie(cfg, clip);
  const pad = geoPath(proj).digits(1);
  const f = (n) => rd(path.join(TMP, `${k}-${n}.json`));
  const pxy = (ll) => proj(ll);
  const geoms = (fc) => ({ type: 'GeometryCollection', geometries: fc.type === 'GeometryCollection' ? fc.geometries : (fc.features || []).map((x) => x.geometry).filter(Boolean) });
  const dVan = (fc) => pad(geoms(fc)) || '';
  const items = opdracht.items.filter((i) => i.kaarten.includes(k));
  const kleurMap = isHoofd ? KLEUR_HOOFD : KLEUR_BELGIE;

  // eenheden per SU_A3
  const eenh = {};
  for (const ft of f('eenheden').features) (eenh[schoon(ft.properties.SU_A3)] ||= []).push(ft);
  const dEenheid = (code) => (eenh[code] ? dVan({ features: eenh[code] }) : '');
  const klasse = (code) => 'land land-' + (kleurMap[code] || 'overig');

  // welke eenheden horen bij items op deze kaart
  const eenhedenItem = (it) => (it.geo.bron && it.geo.bron.laag === 'eenheden' ? it.geo.bron.waarden : []);
  const eenItem = {};   // eenheid -> item met precies die ene eenheid
  for (const it of items) if (eenhedenItem(it).length === 1 && it.soort === 'vlak') eenItem[eenhedenItem(it)[0]] = it;
  const gebruikt = new Set();
  const lagen = { land: [], meren: [], gebergte: [], grenzen: [], rivieren: [], lijnen: [], raak: [], stippen: [], codes: [] };
  const attr = (it, rol) => `id="${k}-${it.id}-${rol}" data-item="${it.id}" data-rol="${rol}"`;
  const vlakDelen = new Set();

  // --- landvlakken van items
  for (const it of items) {
    if (it.soort !== 'vlak' || !it.geo.bron || it.geo.bron.laag !== 'eenheden') continue;
    const w = eenhedenItem(it);
    if (w.length === 1) {
      if (vlakDelen.has(w[0])) continue;       // al als deel van een samengesteld item getekend
      gebruikt.add(w[0]);
      lagen.land.push(`<path ${attr(it, 'vlak')} class="${klasse(w[0])}" d="${dEenheid(w[0])}"/>`);
    } else {
      const delen = w.map((code) => {
        gebruikt.add(code); vlakDelen.add(code);
        const sub = eenItem[code];
        const a = sub ? attr(sub, 'vlak') : `id="${k}-${it.id}-deel-${code.toLowerCase()}"`;
        return `<path ${a} class="${klasse(code)}" d="${dEenheid(code)}"/>`;
      });
      lagen.land.push(`<g ${attr(it, 'vlak')}>${delen.join('')}</g>`);
    }
  }
  // eenheden zonder eigen item die wel een kleur hebben (Brussels gewest in de uitsnede)
  const gewest = [];
  for (const code of Object.keys(kleurMap)) {
    if (gebruikt.has(code) || !eenh[code]) continue;
    gebruikt.add(code);
    gewest.push(code);
    lagen.land.push(`<path id="${k}-gewest-${code.toLowerCase()}" class="${klasse(code)} gewest" d="${dEenheid(code)}"/>`);
  }
  // overige landen: één pad
  const overig = Object.keys(eenh).filter((c) => !gebruikt.has(c)).flatMap((c) => eenh[c]);
  lagen.land.unshift(`<path class="land land-overig" d="${dVan({ features: overig })}"/>`);

  // Ruhrgebied e.d. met een handgetekende vorm
  for (const it of items) {
    const b = it.geo.bron;
    if (!b || b.laag !== 'hand') continue;
    const pts = b.vorm.map((ll) => pxy(ll));
    const d = 'M' + pts.map((p) => r1(p[0]) + ',' + r1(p[1])).join('L') + 'Z';
    lagen.land.push(`<path ${attr(it, 'vlak')} class="land land-duitsland ruhr-rand" d="${d}"/>`);
  }

  // --- Normandië en Bretagne: onzichtbare raakvlakken
  if (isHoofd) {
    const a1 = f('admin1');
    for (const it of items) {
      const b = it.geo.bron;
      if (!b || b.laag !== 'admin1') continue;
      const sel = a1.features.filter((x) => b.waarden.includes(schoon(x.properties.region)));
      lagen.raak.push(`<path ${attr(it, 'raak')} class="raak" fill="transparent" stroke="none" d="${dVan({ features: sel })}"/>`);
    }
  }

  // --- meren
  const meren = f('meren');
  lagen.meren.push(`<path class="meer" d="${dVan(meren)}"/>`);

  // --- gebergten
  const kromme = line().curve(curveCatmullRom).x((p) => p[0]).y((p) => p[1]);
  for (const it of items) {
    const b = it.geo.bron;
    if (!b) continue;
    if (b.laag === 'band') {
      const d = kromme(b.lijn.map(pxy)).replace(/(\d+\.\d{2})\d*/g, (m, x) => String(r1(+x)));
      lagen.gebergte.push(`<path ${attr(it, 'vlak')} class="gebergte" fill="none" stroke-width="${b.breedte}" d="${d}"/>`);
    } else if (b.laag === 'ellips' && b.kaart === k) {
      const [cx, cy] = pxy(b.midden);
      lagen.gebergte.push(`<ellipse ${attr(it, 'vlak')} class="gebergte gebergte-vlek" cx="${r1(cx)}" cy="${r1(cy)}" rx="${b.rx}" ry="${b.ry}" transform="rotate(${b.draai} ${r1(cx)} ${r1(cy)})"/>`);
    }
  }

  // --- grenzen
  const gr = f('landsgrenzen');
  lagen.grenzen.push(`<path class="grens" d="${dVan(gr)}"/>`);
  if (isHoofd) lagen.grenzen.push(`<path class="regiogrens" d="${dVan(f('vk-regiogrenzen'))}"/>`);
  else {
    lagen.grenzen.push(`<path class="regiogrens" d="${dVan(f('be-taalgrens'))}"/>`);
  }

  // --- rivieren
  const riv = f('rivieren').features;
  const perNaam = (n) => riv.filter((x) => schoon(x.properties.name_en) === n);
  const rivItems = items.filter((i) => i.soort === 'lijn');
  const itemNamen = new Set();
  for (const it of rivItems) {
    const fs_ = it.geo.bron.waarden.flatMap(perNaam);
    it.geo.bron.waarden.forEach((n) => itemNamen.add(n));
    const d = dVan({ features: fs_ });
    lagen.rivieren.push(`<path ${attr(it, 'lijn')} class="rivier" fill="none" d="${d}"/>`);
    lagen.raak.push(`<path ${attr(it, 'raak')} class="raak raak-lijn" fill="none" stroke="transparent" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" pointer-events="stroke" d="${d}"/>`);
  }
  const deco = (isHoofd ? DECO_HOOFD : DECO_BELGIE).filter((n) => !itemNamen.has(n)).flatMap(perNaam);
  lagen.rivieren.unshift(`<path class="rivier rivier-deco" fill="none" d="${dVan({ features: deco })}"/>`);

  // --- stippellijn rond het VK
  if (isHoofd) {
    const kl = line().curve(curveCatmullRomClosed).x((p) => p[0]).y((p) => p[1]);
    const d = kl(VK_LIJN.map(pxy)).replace(/(\d+\.\d{2})\d*/g, (m, x) => String(r1(+x)));
    lagen.lijnen.push(`<path id="hoofd-vk-lijn" class="vk-lijn" fill="none" d="${d}"/>`);
  }

  // --- stippen en codes
  const R = D.stipStraal, A = D.codeAfstand;
  for (const it of items) {
    const st = opdracht.codestijlen[it.stijl];
    const c = (it.correctie && it.correctie[k]) || {};
    let stip = null;
    if (it.soort === 'stip') {
      stip = c.stip || pxy(it.geo.punt);
      lagen.stippen.push(`<circle ${attr(it, 'stip')} class="stip" cx="${r1(stip[0])}" cy="${r1(stip[1])}" r="${R}"/>`);
    }
    let x, y, anker = 'middle';
    if (c.code) { [x, y] = c.code; if (stip && it.geo.codeKant) anker = ankerVan(it.geo.codeKant[k]); }
    else if (stip) {
      const kant = (it.geo.codeKant && it.geo.codeKant[k]) || 'rechts';
      ({ x, y, anker } = plekBijStip(stip, kant, st.grootte, R, A));
    } else {
      const ll = it.geo.code && it.geo.code[k];
      if (!ll) { log('WAARSCHUWING: geen codeplek voor', it.id, 'op', k); continue; }
      [x, y] = pxy(ll);
    }
    lagen.codes.push(`<text ${attr(it, 'code')} class="code code-${it.stijl}" x="${r1(x)}" y="${r1(y)}" text-anchor="${anker}" dominant-baseline="central">${esc(it.code)}</text>`);
  }

  // lege paden (zonder vorm, bv. geen taalgrens) weglaten
  for (const key of Object.keys(lagen)) lagen[key] = lagen[key].filter((x) => !/ d=""/.test(x));
  const kustD = dVan(f('land'));
  return { lagen, kustD, proj };
}

function ankerVan(kant) { return kant.includes('links') ? 'end' : kant.includes('rechts') ? 'start' : 'middle'; }
function plekBijStip(s, kant, grootte, R, A) {
  const anker = ankerVan(kant);
  const dx = R + A, dy = R + A + grootte * 0.45;
  let x = s[0], y = s[1];
  if (kant === 'links') x -= dx; else if (kant === 'rechts') x += dx;
  else if (kant === 'boven') y -= dy; else if (kant === 'onder') y += dy;
  else {
    const hx = R + A * 0.6, hy = R + A * 0.6 + grootte * 0.3;
    x += kant.includes('links') ? -hx : hx;
    y += kant.includes('boven') ? -hy : hy;
  }
  return { x, y, anker };
}

// ---------------------------------------------------------------- stijl (CSS in de SVG)
function maakCss(opdracht) {
  const d = (n) => D[n];
  const w = (sel, body) => `:where(${sel}){${body}}`;
  const r = [];
  r.push(w('.zee', `fill:${K.zee}`));
  r.push(w('.meer', `fill:${K.meer};stroke:none`));
  r.push(w('.land', 'stroke:none'));
  r.push(w('.land-overig', `fill:${K.overig}`));
  r.push(w('.land-ierland', `fill:${K.ierland}`));
  r.push(w('.land-vk', `fill:${K.vk}`));
  r.push(w('.land-noord-ierland', `fill:${K.noordIerland}`));
  r.push(w('.land-nederland', `fill:${K.nederland}`));
  r.push(w('.land-belgie', `fill:${K.belgie}`));
  r.push(w('.land-luxemburg', `fill:${K.luxemburg}`));
  r.push(w('.land-duitsland', `fill:${K.duitsland}`));
  r.push(w('.land-frankrijk', `fill:${K.frankrijk}`));
  r.push(w('.kust', `fill:none;stroke:${K.kust};stroke-width:${d('kust')};stroke-linejoin:round`));
  r.push(w('.grens', `fill:none;stroke:${K.landsgrens};stroke-width:${d('landsgrens')};stroke-linejoin:round`));
  r.push(w('.regiogrens', `fill:none;stroke:${K.regiogrens};stroke-width:${d('regiogrens')};stroke-dasharray:3 2`));
  r.push(w('.gewest', `stroke:${K.landsgrens};stroke-width:0.6`));
  r.push(w('.rivier', `fill:none;stroke:${K.rivier};stroke-width:${d('rivier')};stroke-linecap:round;stroke-linejoin:round`));
  r.push(w('.rivier-deco', `stroke-width:${d('riverDeco')}`));
  r.push(w('.gebergte', `stroke:${K.gebergte};stroke-opacity:${stijl.gebergteOpacity};stroke-linecap:round;stroke-linejoin:round;pointer-events:stroke`));
  r.push(w('.gebergte-vlek', `fill:${K.gebergte};fill-opacity:${stijl.gebergteOpacity};stroke:none;pointer-events:all`));
  r.push(w('.vk-lijn', `pointer-events:none;fill:none;stroke:${K.vkLijn};stroke-width:${d('vkLijn')};stroke-dasharray:0.1 7;stroke-linecap:round`));
  r.push(w('.ruhr-rand', `stroke:${K.ruhrRand};stroke-width:${d('ruhrRand')};stroke-dasharray:1.5 2`));
  r.push(w('.stip', `fill:${K.stip}`));
  r.push(w('.kader-belgie', `fill:none;pointer-events:none`));
  r.push(`.code{font-family:${stijl.lettertype};user-select:none}`);
  for (const [n, s] of Object.entries(opdracht.codestijlen)) {
    r.push(w(`.code-${n}`, `fill:${s.kleur};font-size:${s.grootte}px;font-weight:${s.vet ? 700 : 400};font-style:${s.schuin ? 'italic' : 'normal'}`));
  }
  return r.join('\n');
}

// ---------------------------------------------------------------- hoofdprogramma
async function main() {
  const id = process.argv[2] || 'west-europa';
  const mapOpd = path.join(ROOT, 'opdrachten', id);
  const opdracht = rd(path.join(mapOpd, 'opdracht.json'));
  await downloaden();
  log('voorbewerken met mapshaper ...');
  voorbewerken('hoofd', HOOFD);
  voorbewerken('belgie', BELGIE);

  const h = tekenKaart('hoofd', HOOFD, opdracht);
  const b = tekenKaart('belgie', BELGIE, opdracht);
  const L = (l) => l.join('\n    ');
  const laagKaart = (k, o, kader) => `
    <g class="laag-lijnen">${L(o.lagen.lijnen)}</g>
    <g class="laag-land">
    ${L(o.lagen.land)}
    </g>
    <g class="laag-meren">${L(o.lagen.meren)}</g>
    <g class="laag-gebergte" clip-path="url(#land-${k})">
    ${L(o.lagen.gebergte)}
    </g>
    <g class="laag-kust"><use href="#kustvorm-${k}" class="kust"/></g>
    <g class="laag-grenzen">
    ${L(o.lagen.grenzen)}
    </g>
    <g class="laag-rivieren">
    ${L(o.lagen.rivieren)}
    </g>
    <g class="laag-raak">
    ${L(o.lagen.raak)}
    </g>
    <g class="laag-stippen">
    ${L(o.lagen.stippen)}
    </g>
    <g class="laag-codes">
    ${L(o.lagen.codes)}
    </g>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" id="topokaart">
  <defs>
    <clipPath id="land-hoofd"><path id="kustvorm-hoofd" d="${h.kustD}"/></clipPath>
    <clipPath id="land-belgie"><path id="kustvorm-belgie" d="${b.kustD}"/></clipPath>
    <clipPath id="kader-belgie"><path d="${BELGIE.frame}"/></clipPath>
    <style>
${maakCss(opdracht)}
    </style>
  </defs>
  <g id="hoofd" data-kaart="hoofd">
    <rect class="zee" x="0" y="0" width="${W}" height="${H}"/>${laagKaart('hoofd', h)}
  </g>
  <g id="belgie" data-kaart="belgie">
    <g clip-path="url(#kader-belgie)">
    <rect class="zee" x="0" y="1000" width="420" height="400"/>${laagKaart('belgie', b)}
    </g>
    <path class="kader-belgie" d="${BELGIE.frame}" stroke="${K.kaderRand}" stroke-width="${D.kader + 2 * D.kaderRand}" stroke-linejoin="miter"/>
    <path class="kader-belgie" d="${BELGIE.frame}" stroke="${K.kaderWit}" stroke-width="${D.kader}" stroke-linejoin="miter"/>
  </g>
  <g id="namen"></g>
</svg>
`;
  const uit = path.join(mapOpd, opdracht.kaart);
  fs.writeFileSync(uit, svg);
  log(`\nkaart.svg geschreven: ${uit} (${(Buffer.byteLength(svg) / 1000).toFixed(0)} kB)`);
  controle(svg, opdracht, { h, b });
}

// ---------------------------------------------------------------- controlerapport
function controle(svg, opdracht, o) {
  const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  let ok = 0; const fout = [];
  for (const it of opdracht.items) {
    const ontbreekt = [];
    for (const k of it.kaarten) {
      const eis = [`${k}-${it.id}-code`];
      if (it.soort === 'stip') eis.push(`${k}-${it.id}-stip`);
      if (it.soort === 'lijn') eis.push(`${k}-${it.id}-lijn`, `${k}-${it.id}-raak`);
      if (it.soort === 'vlak') eis.push(it.geo.bron.laag === 'admin1' ? `${k}-${it.id}-raak` : `${k}-${it.id}-vlak`);
      for (const e of eis) if (!ids.has(e)) ontbreekt.push(e);
    }
    if (ontbreekt.length) fout.push(`${it.code} ${it.id}: ontbreekt ${ontbreekt.join(', ')}`);
    else ok++;
  }
  // lege paden (geen vorm gevonden)
  const leeg = [...svg.matchAll(/<path ([^>]*?) d=""/g)].map((m) => (m[1].match(/id="([^"]+)"/) || [, '(zonder id)'])[1]);
  for (const l of leeg) fout.push('lege vorm: ' + l);
  for (const t of ['hoofd-brussel-stip', 'belgie-brussel-stip', 'hoofd-maas-lijn', 'belgie-maas-lijn', 'belgie-maas-code', 'belgie-brussel-code']) {
    if (!ids.has(t)) fout.push('ontbreekt: ' + t);
  }
  // stukken per rivier
  for (const it of opdracht.items.filter((i) => i.soort === 'lijn')) {
    for (const k of it.kaarten) {
      const m = svg.match(new RegExp(`id="${k}-${it.id}-lijn"[^>]* d="([^"]*)"`));
      log(`  rivier ${it.geo.bron.waarden.join('/')} (${k}): ${m ? (m[1].match(/M/g) || []).length : 0} stukken`);
    }
  }
  log(`\n${ok}/${opdracht.items.length} items gevonden` + (ids.has('belgie-brussel-stip') && ids.has('belgie-maas-lijn') ? ' (Brussel en Maas ook in de uitsnede)' : ''));
  if (fout.length) { log('WAARSCHUWINGEN:'); fout.forEach((x) => log('  - ' + x)); process.exitCode = 1; }
}

main().catch((e) => { console.error(e); process.exit(1); });
