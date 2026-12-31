/**
 * Genera app/data/municipalSurface.json, que la API pública todavía no entrega. Uso, con el backend encendido:
 *   node scripts/make-territory-data.mjs [URL de la API]
 *
 * Es la superficie aproximada en km² de cada municipio (por código oficial), del área de los límites publicados sobre el elipsoide WGS84.
 */
import { writeFileSync } from "node:fs";

const [api = "http://127.0.0.1:8000/api/public"] = process.argv.slice(2);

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

if (Object.keys(surface).length !== 87) throw new Error("Los límites publicados no son los de los 87 municipios");
writeFileSync("app/data/municipalSurface.json", JSON.stringify(surface, null, 1) + "\n");
const { features: regions } = await get("region-boundaries");
console.log("km² por región:", regions.map((item) => `${item.properties.name} ${Math.round(area(item.geometry))}`).join(", "), "| municipios:", Math.round(Object.values(surface).reduce((a, b) => a + b, 0)));
