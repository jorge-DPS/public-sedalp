/**
 * Genera los datos por municipio que la API pública todavía no entrega. Uso, con el backend encendido:
 *   node scripts/make-territory-data.mjs [ruta de populations.json] [URL de la API]
 *
 * - app/data/censusAges.json: habitantes por sexo, área y grupo de cinco años. Fuente: INE, censos 2001, 2012 y 2024,
 *   del archivo con el que el backend carga sus tablas (solo se lee).
 * - app/data/municipalSurface.json: superficie aproximada en km², del área de los límites publicados sobre el elipsoide WGS84.
 * Ambos usan el código oficial del municipio como clave.
 */
import { readFileSync, writeFileSync } from "node:fs";

const [source = "../backend-sedalp/database/seeders/Population/data/populations.json", api = "http://127.0.0.1:8000/api/public"] = process.argv.slice(2);
const YEARS = [2001, 2012, 2024];
const PARTS = [["urban", "male"], ["urban", "female"], ["rural", "male"], ["rural", "female"]];

const rows = JSON.parse(readFileSync(source, "utf8"));
const codes = [...new Set(rows.map((row) => row.code))].sort();
const ages = Object.fromEntries(codes.map((code) => [code, YEARS.map((year) => PARTS.map(([area, sex]) =>
  rows.find((row) => row.code === code && row.year === year && row.area === area && row.sex === sex)?.by_age ?? []))]));

const AXIS = 6378.137, E2 = 0.00669437999014, E = Math.sqrt(E2);
/** Seno de la latitud que conserva el área, por el radio: suma directa de áreas en km². */
const band = (lat) => {
  const s = Math.sin(lat * Math.PI / 180);
  return AXIS ** 2 * (1 - E2) * (s / (1 - E2 * s * s) + Math.atanh(E * s) / E) / 2;
};
const ringArea = (ring) => Math.abs(ring.slice(1).reduce((sum, [lon, lat], index) => sum + (lon - ring[index][0]) * Math.PI / 180 * (band(lat) + band(ring[index][1])) / 2, 0));
const area = ({ type, coordinates }) => (type === "Polygon" ? [coordinates] : coordinates).reduce((sum, [outer, ...holes]) => sum + ringArea(outer) - holes.reduce((all, hole) => all + ringArea(hole), 0), 0);

const get = async (path) => (await fetch(`${api}/${path}`)).json();
const catalog = (await Promise.all([1, 2].map((page) => get(`municipalities?per_page=50&page=${page}`)))).flatMap((page) => page.data);
const codeOf = new Map(catalog.map((item) => [item.id, item.official_code]));
const { features } = await get("municipality-boundaries");
const surface = Object.fromEntries(features.map((feature) => [codeOf.get(feature.properties.municipality_id), Math.round(area(feature.geometry) * 10) / 10]).sort(([a], [b]) => a.localeCompare(b)));

if (codes.length !== 87 || codes.some((code) => !(code in surface))) throw new Error("Los códigos del censo y del catálogo no coinciden");
writeFileSync("app/data/censusAges.json", JSON.stringify(ages) + "\n");
writeFileSync("app/data/municipalSurface.json", JSON.stringify(surface, null, 1) + "\n");
const { features: regions } = await get("region-boundaries");
console.log("km² por región:", regions.map((item) => `${item.properties.name} ${Math.round(area(item.geometry))}`).join(", "), "| municipios:", Math.round(Object.values(surface).reduce((a, b) => a + b, 0)));
