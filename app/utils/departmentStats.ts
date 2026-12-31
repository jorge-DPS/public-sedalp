/** Cálculos y titulares de la página departamental, y siluetas de los límites publicados. */
import type { MultiPolygon, Polygon, Position } from "geojson";

const NO_STATUS = "Sin estado informado";

const STATUS_GROUPS = [
  { key: "terminados", label: "Terminados o en cierre", codes: ["concluido_cierre"] },
  { key: "marcha", label: "En marcha", codes: ["en_ejecucion"] },
  { key: "por-empezar", label: "Por empezar", codes: ["en_contratacion", "sin_inicio_cartera", "gestion_financiamiento"] },
  { key: "detenidos", label: "Detenidos o con retraso", codes: ["paralizado_retrasado"] },
  { key: "sin-estado", label: NO_STATUS, codes: [] },
] as const;
export type StatusGroupKey = (typeof STATUS_GROUPS)[number]["key"];

const groupOf = (code: string): StatusGroupKey => STATUS_GROUPS.find((group) => (group.codes as readonly string[]).includes(code))?.key ?? "sin-estado";
/** Estado de un proyecto con las palabras de la página. */
export const statusLabel = (code: string): string => STATUS_GROUPS.find((group) => group.key === groupOf(code))!.label;

/** Cada proyecto cae en un solo grupo, así que siempre suman el total; lo no reconocido va a «Sin estado informado», que solo sale si hace falta. */
export function statusGroups(projects: readonly { statusCode: string; cost: number }[]): { key: StatusGroupKey; label: string; count: number; cost: number }[] {
  return STATUS_GROUPS.map(({ key, label }) => {
    const own = projects.filter((project) => groupOf(project.statusCode) === key);
    return { key, label, count: own.length, cost: own.reduce((sum, project) => sum + project.cost, 0) };
  }).filter((group) => group.key !== "sin-estado" || group.count);
}

const FRACTIONS = [
  [1 / 2, "Uno de cada dos"], [1 / 3, "Uno de cada tres"], [1 / 4, "Uno de cada cuatro"], [1 / 5, "Uno de cada cinco"],
  [2 / 3, "Dos de cada tres"], [3 / 4, "Tres de cada cuatro"],
] as const;

/** Fracción sencilla en palabras, solo si queda a menos de 1,5 puntos. */
export const fractionWords = (share: number): string | undefined => FRACTIONS.find(([value]) => Math.abs(value - share) <= 0.015)?.[1];

/** Titular de avance: una fracción sencilla o, si no hay una cercana, el porcentaje. */
export function progressHeadline(moving: number, total: number): string {
  const share = total > 0 ? moving / total : 0;
  const words = fractionWords(share);
  if (!words) return `El ${Math.round(share * 100)} % de los proyectos ya está en marcha o terminó`;
  return words.startsWith("Uno") ? `${words} proyectos ya está en marcha o terminó` : `${words} proyectos ya están en marcha o terminaron`;
}

/** Parte del territorio en palabras: «la mitad» si ronda el 50 %; si no, el porcentaje. */
export const territoryPart = (share: number): string => Math.abs(share - 0.5) <= 0.015 ? "la mitad" : `el ${Math.round(share * 100)} %`;

interface RegionProject { statusCode: string; cost: number; regionIds: readonly number[] }
const MOVING = ["en_ejecucion", "concluido_cierre"];
export const isMoving = (project: { statusCode: string }): boolean => MOVING.includes(project.statusCode);

/** Cartera de cada región. Un proyecto que cruza varias cuenta completo en cada una: las filas no se suman. */
export function regionProjects(projects: readonly RegionProject[], ids: readonly number[]): { id: number; total: number; moving: number; cost: number }[] {
  return ids.map((id) => {
    const own = projects.filter((project) => project.regionIds.includes(id));
    return { id, total: own.length, moving: own.filter(isMoving).length, cost: own.reduce((sum, project) => sum + project.cost, 0) };
  });
}

/** Rangos de la matriz de regiones: menos del primero, entre los dos, más del segundo. */
export const INVESTMENT_LIMITS = [1_000_000_000, 2_000_000_000] as const;
export const POPULATION_LIMITS = [150_000, 300_000] as const;
export const bandOf = (value: number, [low, high]: readonly [number, number]): 0 | 1 | 2 => value < low ? 0 : value <= high ? 1 : 2;

type Boundary = { geometry: Polygon | MultiPolygon };
const polygonsOf = ({ geometry }: Boundary): Position[][][] => geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
const RAD = Math.PI / 180;

/** Área relativa de un anillo sobre la esfera; solo sirve para comparar límites entre sí. */
const ringArea = (ring: Position[]): number => Math.abs(ring.reduce((sum, [lon = 0, lat = 0], index) => {
  const [lastLon = 0, lastLat = 0] = ring[index - 1] ?? [lon, lat];
  return sum + (lon - lastLon) * RAD * (2 + Math.sin(lastLat * RAD) + Math.sin(lat * RAD));
}, 0));

/** Parte del territorio que ocupa cada límite, en el mismo orden (0 a 1). */
export function areaShares(features: readonly Boundary[]): number[] {
  const areas = features.map((feature) => polygonsOf(feature).reduce((sum, [outer = [], ...holes]) =>
    sum + ringArea(outer) - holes.reduce((inner, hole) => inner + ringArea(hole), 0), 0));
  const total = areas.reduce((sum, area) => sum + area, 0);
  return areas.map((area) => total > 0 ? area / total : 0);
}

type Point = [number, number];

export interface Silhouette {
  width: number;
  height: number;
  /** Una por límite, en el mismo orden, con un punto interior para señalarla. */
  shapes: { path: string; x: number; y: number; ring: Point[]; box: { x: number; y: number; width: number; height: number } }[];
}

/** Punto dentro del anillo: el centro del tramo más ancho a la altura media de sus vértices. */
function insidePoint(ring: Point[]): Point {
  const y = ring.reduce((sum, point) => sum + point[1], 0) / ring.length + 0.01;
  const cuts = ring.flatMap(([x, py], index) => {
    const [lastX, lastY] = ring[index - 1] ?? [x, py];
    return (py > y) !== (lastY > y) ? [lastX + (y - lastY) / (py - lastY) * (x - lastX)] : [];
  }).sort((a, b) => a - b);
  let best: Point = [cuts[0] ?? 0, cuts[1] ?? 0];
  for (let i = 2; i + 1 < cuts.length; i += 2) if (cuts[i + 1]! - cuts[i]! > best[1] - best[0]) best = [cuts[i]!, cuts[i + 1]!];
  return [(best[0] + best[1]) / 2, y];
}

/**
 * Siluetas en un lienzo de 1000 de alto. Redondear a `step` quita los puntos que no se ven y mantiene unidos los límites vecinos.
 * Con `frame`, los límites se dibujan en el lienzo de esos otros: los municipios sobre el mapa de regiones.
 */
export function silhouette(features: readonly Boundary[], step = 1, frame = features): Silhouette | undefined {
  let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
  for (const ring of frame.flatMap(polygonsOf).flat()) for (const [lon = 0, lat = 0] of ring) {
    west = Math.min(west, lon); east = Math.max(east, lon);
    south = Math.min(south, lat); north = Math.max(north, lat);
  }
  if (!(north > south)) return undefined;
  const height = 1000;
  const scaleY = height / (north - south);
  const scaleX = scaleY * Math.cos(((north + south) / 2) * RAD);
  const snap = (value: number) => Math.round(value / step) * step;
  const shapes = features.map((feature) => {
    const rings = polygonsOf(feature).flat()
      .map((ring) => ring.map(([lon = 0, lat = 0]): Point => [snap((lon - west) * scaleX), snap((north - lat) * scaleY)])
        .filter(([x, y], index, all) => x !== all[index - 1]?.[0] || y !== all[index - 1]?.[1]))
      .filter((ring) => ring.length > 3);
    const ring = rings.reduce<Point[]>((longest, item) => item.length > longest.length ? item : longest, []);
    const [x, y] = insidePoint(ring);
    const [xs, ys] = [0, 1].map((axis) => rings.flat().reduce(([low, high], point) => [Math.min(low!, point[axis]!), Math.max(high!, point[axis]!)], [Infinity, -Infinity])) as [Point, Point];
    return { path: rings.map((item) => "M" + item.map((point) => point.join(" ")).join("L") + "Z").join(""), x, y, ring, box: { x: xs[0], y: ys[0], width: xs[1] - xs[0], height: ys[1] - ys[0] } };
  });
  return { width: Math.ceil((east - west) * scaleX), height, shapes };
}
