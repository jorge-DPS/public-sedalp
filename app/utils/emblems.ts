/** Emblemas de provincias: su silueta real, con los mismos límites que ya dibuja el mapa. */
import { silhouette, type Silhouette } from "./departmentStats.ts";
import { boxAround, type Box } from "./regionCamera.ts";

type Features = Parameters<typeof silhouette>[0];
const drawn = new WeakMap<Features, Silhouette | undefined>();
/** El trazo ligero de un nivel; se calcula una sola vez aunque lo usen el mapa, la lista y la franja. */
export function outline(features: Features): Silhouette | undefined {
  if (!drawn.has(features)) drawn.set(features, silhouette(features));
  return drawn.get(features);
}

/** Reparte en grupos según una clave (Map.groupBy falta en navegadores de hace pocos años). */
export function groupBy<Item, Key>(items: readonly Item[], key: (item: Item) => Key): Map<Key, Item[]> {
  const groups = new Map<Key, Item[]>();
  for (const item of items) groups.set(key(item), [...groups.get(key(item)) ?? [], item]);
  return groups;
}

export interface Emblem { path: string; viewBox: string }

/** Detalle de sobra para unos 30 px. */
const DETAIL = 90;
/** Parte del círculo que ocupa la silueta. */
const FILL = 0.62;

/** Une uno o varios límites en una silueta centrada en su círculo, con menos puntos. */
export function emblemOf(shapes: readonly { path: string; box: Box }[]): Emblem | undefined {
  if (!shapes.length) return undefined;
  const box = boxAround(shapes.map((shape) => shape.box));
  const longest = Math.max(box.width, box.height);
  const step = longest / DETAIL;
  const path = shapes.flatMap((shape) => shape.path.split("Z")).flatMap((ring) => {
    const points = ring.slice(1).split("L").map((point) => point.split(" ").map((value) => Math.round(Number(value) / step)).join(" "));
    const kept = points.filter((point, index) => point !== points[index - 1]);
    return kept.length > 3 ? ["M" + kept.join("L") + "Z"] : [];
  }).join("");
  const size = DETAIL / FILL;
  return { path, viewBox: [(box.x + box.width / 2) / step - size / 2, (box.y + box.height / 2) / step - size / 2, size, size].map((value) => Math.round(value * 10) / 10).join(" ") };
}
