// Genera la imagen del hero de SIMRED: un panorama de las 7 regiones de La Paz.
// Uso: node scripts/make-simred-hero.mjs node_modules/sharp app/assets/images/simred/sitd-hero-regiones.webp
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";

const [, , sharpPath, out, outPng] = process.argv;
const sharp = createRequire(import.meta.url)(sharpPath);

const W = 2880, H = 1100, HORIZON = 820, STEP = 4;
let seed = 20261216;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const noise = (() => {
  const v = Array.from({ length: 4096 }, rnd);
  return (x, f) => { const p = x * f; const i = Math.floor(p); const t = p - i; const s = t * t * (3 - 2 * t); return v[i & 4095] * (1 - s) + v[(i + 1) & 4095] * s; };
})();
const fbm = (x, base) => noise(x, base) * 0.55 + noise(x + 999, base * 2.3) * 0.3 + noise(x + 3333, base * 5.1) * 0.15;
const smooth = (t) => t * t * (3 - 2 * t);
const peak = (x, c, w, h) => h * Math.max(0, 1 - Math.abs(x - c) / w) ** 1.6;

// Orden de izquierda a derecha: de las tierras bajas del norte al altiplano del sur.
const regions = [
  { name: "Amazónica", color: "#BC963A" },
  { name: "Yungas", color: "#C34D67" },
  { name: "Valles Interandinos Norte", color: "#3078B4" },
  { name: "Altiplano Norte", color: "#725681" },
  { name: "Metropolitana", color: "#9467BD" },
  { name: "Valles Interandinos Sur", color: "#D17836" },
  { name: "Altiplano Sur", color: "#508D36" },
];
const SEG = W / regions.length;

// Perfil de cada región en tres planos (lejos, medio, cerca), en píxeles sobre el horizonte.
const profiles = [
  (x, l) => [110 + fbm(x, 0.008) * 70, 60 + Math.abs(Math.sin(x / 31)) * 26 + fbm(x, 0.04) * 30, 30 + Math.abs(Math.sin(x / 23)) * 18 + fbm(x, 0.08) * 14][l], // selva
  (x, l) => [220 + fbm(x, 0.01) * 200, 150 + Math.abs(Math.sin(x / 70)) * 150 + fbm(x, 0.03) * 40, 60 + fbm(x, 0.02) * 70][l], // yungas
  (x, l) => [180 + fbm(x, 0.007) * 200, 90 + Math.abs(Math.sin(x / 110)) * 70 + fbm(x, 0.03) * 30, 50 + Math.abs(Math.sin(x / 90)) * 50][l], // valles norte
  (x, l) => [300 + fbm(x, 0.008) * 160 + peak(x, 3.45 * SEG, 90, 120), 8 + fbm(x, 0.02) * 6, 4][l], // titicaca y cordillera real
  (x, l) => [200 + fbm(x, 0.006) * 80 + peak(x, 4.5 * SEG, 260, 420) + peak(x, 4.5 * SEG - 70, 80, 70) + peak(x, 4.5 * SEG + 80, 90, 60), 90 + fbm(x, 0.02) * 60, 40 + fbm(x, 0.03) * 25][l], // illimani y la ciudad
  (x, l) => [170 + fbm(x, 0.007) * 170, 70 + 100 * smooth(Math.max(0, Math.min(1, (Math.sin(x / 75) + 0.1) * 3))) + fbm(x, 0.05) * 12, 40 + fbm(x, 0.02) * 40][l], // mesetas y cañones
  (x, l) => [100 + fbm(x, 0.005) * 40 + peak(x, 6.55 * SEG, 230, 330), 20 + fbm(x, 0.01) * 14, 10 + fbm(x, 0.02) * 8][l], // altiplano sur y volcán
];

function height(x, layer) {
  const p = x / SEG - 0.5;
  const i = Math.max(0, Math.min(regions.length - 1, Math.floor(p)));
  const j = Math.min(regions.length - 1, i + 1);
  const t = smooth(Math.max(0, Math.min(1, (p - i - 0.35) / 0.3)));
  const a = profiles[i](x, layer), b = profiles[j](x, layer);
  return a * (1 - t) + b * t;
}

function ridge(layer, lift = 0) {
  const pts = [];
  for (let x = 0; x <= W; x += STEP) pts.push([x, HORIZON - lift - height(x, layer)]);
  return pts;
}
const toPath = (pts) => "M0 " + H + " L" + pts.map(([x, y]) => x + " " + y.toFixed(1)).join(" L") + " L" + W + " " + H + " Z";
const toLine = (pts) => "M" + pts.map(([x, y]) => x + " " + y.toFixed(1)).join(" L");

const far = ridge(0, 40), mid = ridge(1, 0), near = ridge(2, -70);

// Nieve: banda bajo la cumbre donde la montaña supera la línea de nieve.
const SNOWLINE = HORIZON - 380;
const snowParts = [];
let run = [];
for (const [x, y] of far) {
  if (y < SNOWLINE) run.push([x, y]); else if (run.length) { snowParts.push(run); run = []; }
}
if (run.length) snowParts.push(run);
const snow = snowParts.filter((r) => r.length > 2).map((r) => {
  const lower = r.map(([x, y]) => [x, Math.min(SNOWLINE + 30, y + (SNOWLINE - y) * (0.55 + fbm(x, 0.06) * 0.5) + 6)]).reverse();
  return `<path d="M${r.concat(lower).map(([x, y]) => x + " " + y.toFixed(1)).join(" L")} Z" fill="url(#snow)"/>`;
}).join("");

// Acentos: la línea de cumbres de cada región, en su color oficial.
const accents = regions.map((region, i) => {
  const from = i * SEG + 30, to = (i + 1) * SEG - 30;
  const pts = far.filter(([x]) => x >= from && x <= to);
  return `<path d="${toLine(pts)}" fill="none" stroke="${region.color}" stroke-width="4" stroke-linecap="round" opacity="0.95"/>`;
}).join("");
const glows = regions.map((region, i) => `<ellipse cx="${(i + 0.5) * SEG}" cy="${HORIZON - 330}" rx="${SEG * 0.7}" ry="300" fill="url(#g${i})"/>`).join("");
const glowDefs = regions.map((region, i) => `<radialGradient id="g${i}"><stop offset="0" stop-color="${region.color}" stop-opacity="0.22"/><stop offset="1" stop-color="${region.color}" stop-opacity="0"/></radialGradient>`).join("");

// Detalles por región.
const details = [];
// Yungas: nubes bajas entre las laderas.
for (let k = 0; k < 7; k++) details.push(`<ellipse cx="${1.1 * SEG + rnd() * 0.8 * SEG}" cy="${HORIZON - 120 - rnd() * 120}" rx="${80 + rnd() * 90}" ry="${10 + rnd() * 8}" fill="#F2F0E6" opacity="${0.025 + rnd() * 0.03}"/>`);
// Valles: terrazas.
for (let k = 0; k < 9; k++) {
  const y = HORIZON - 40 - k * 16;
  details.push(`<path d="M ${2.15 * SEG} ${y} q ${SEG * 0.35} ${-14 - k} ${SEG * 0.7} 0" fill="none" stroke="#3078B4" stroke-opacity="0.18" stroke-width="2"/>`);
}
// Titicaca: reflejos sobre el agua.
for (let k = 0; k < 16; k++) {
  const y = HORIZON - 6 + k * 9;
  const x = 3.08 * SEG + rnd() * SEG * 0.7;
  details.push(`<line x1="${x}" y1="${y}" x2="${x + 30 + rnd() * 90}" y2="${y}" stroke="#F2F0E6" stroke-opacity="${0.08 + rnd() * 0.1}" stroke-width="2"/>`);
}
// Metropolitana: luces de la ciudad en la ladera.
for (let k = 0; k < 140; k++) {
  const x = 4.1 * SEG + rnd() * SEG * 0.8;
  const top = HORIZON - height(x, 1);
  const y = top + 8 + rnd() * (HORIZON - top + 60);
  details.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1 + rnd() * 1.6).toFixed(1)}" fill="#E8C877" opacity="${(0.35 + rnd() * 0.5).toFixed(2)}"/>`);
}
// Altiplano Sur: llanura salina.
details.push(`<ellipse cx="${6.5 * SEG}" cy="${HORIZON - 14}" rx="${SEG * 0.55}" ry="16" fill="#F2F0E6" opacity="0.07"/>`);

// Cielo: estrellas tenues.
const stars = Array.from({ length: 120 }, () => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 420).toFixed(0)}" r="${(0.6 + rnd() * 1.1).toFixed(1)}" fill="#F2F0E6" opacity="${(0.08 + rnd() * 0.3).toFixed(2)}"/>`).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151C27"/><stop offset="0.55" stop-color="#1D2532"/><stop offset="0.78" stop-color="#2B3447"/><stop offset="1" stop-color="#1D2532"/></linearGradient>
  <linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A556A"/><stop offset="1" stop-color="#2E3748"/></linearGradient>
  <linearGradient id="mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C3546"/><stop offset="1" stop-color="#202837"/></linearGradient>
  <linearGradient id="near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18202C"/><stop offset="1" stop-color="#111722"/></linearGradient>
  <linearGradient id="snow" gradientUnits="userSpaceOnUse" x1="0" y1="${HORIZON - 700}" x2="0" y2="${HORIZON - 340}"><stop offset="0" stop-color="#F2F0E6" stop-opacity="0.9"/><stop offset="1" stop-color="#C9CDD4" stop-opacity="0.35"/></linearGradient>
  <clipPath id="snowline"><rect x="0" y="0" width="${W}" height="${HORIZON - 360}"/></clipPath>
  ${glowDefs}
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
${stars}
${glows}
<path d="${toPath(far)}" fill="url(#far)"/>
${snow}
${accents}
<path d="${toPath(mid)}" fill="url(#mid)"/>
${details.join("\n")}
<path d="${toPath(near)}" fill="url(#near)"/>
</svg>`;

const image = sharp(Buffer.from(svg));
await image.clone().webp({ quality: 82 }).toFile(out);
if (outPng) await image.clone().resize(1440).png().toFile(outPng);
writeFileSync(out.replace(/\.webp$/, ".svg"), svg);
console.log("ok", out);
