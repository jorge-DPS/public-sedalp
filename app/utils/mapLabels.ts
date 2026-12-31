/** Nombres de los municipios en su mapa: dentro si caben; si no, a los lados con una línea. Todo en px del visor. */
import { boxAround, cameraFor, labelFor, textWidth, widestSpot, type Box, type Size } from "./regionCamera.ts";

type Point = readonly [number, number];
export interface MapShape { id: number; name: string; ring: readonly Point[]; x: number; y: number; box: Box }
export interface PlacedLabel {
  id: number;
  lines: string[];
  size: number;
  /** Centro del texto si va dentro; si va fuera, el borde que mira al mapa. */
  x: number;
  y: number;
  side: "inside" | "left" | "right";
  /** Punto del municipio al que llega la línea. */
  to?: Point;
  /** Sin lugar libre: se muestra solo al señalar su municipio. */
  quiet?: boolean;
}

export interface PlacedMap { camera: Box; labels: PlacedLabel[]; /** Alto ocupado desde arriba. */ height: number }

const LINE = 1.2;
const SPACE = 7;

/** Corta un nombre en líneas de hasta `max` px, sin dejar un «de» solo. */
export function wrapName(name: string, max: number, size: number): string[] {
  return name.replace(/ (de|del) /g, "\u00a0$1 ").split(" ").reduce<string[]>((lines, word) => {
    const joined = lines.length ? `${lines.at(-1)} ${word}` : word;
    return lines.length && textWidth(joined) * size <= max ? [...lines.slice(0, -1), joined] : [...lines, word];
  }, []);
}

interface Outside { id: number; lines: string[]; size: number; to: Point; height: number; y: number }

/** Reparte los textos de un lado en su orden, lo más cerca posible de su punto, sin encimarse ni salir del alto. */
function stack(items: Outside[], height: number): void {
  // Los que chocan forman un bloque que se centra entre sus puntos.
  const blocks: { items: Outside[]; size: number; start: number }[] = [];
  const total = (list: Outside[]) => list.reduce((sum, item) => sum + item.height + SPACE, 0);
  const settleBlock = (list: Outside[]) => {
    const size = total(list);
    let used = 0;
    const wanted = list.reduce((sum, item) => { const start = item.to[1] - used - item.height / 2; used += item.height + SPACE; return sum + start; }, 0) / list.length;
    return { items: list, size, start: Math.max(0, Math.min(wanted, height - size + SPACE)) };
  };
  for (const item of items) {
    let block = settleBlock([item]);
    while (blocks.length && blocks.at(-1)!.start + blocks.at(-1)!.size > block.start) block = settleBlock([...blocks.pop()!.items, ...block.items]);
    blocks.push(block);
  }
  for (const block of blocks) {
    let top = block.start;
    for (const item of block.items) {
      item.y = top + item.height / 2;
      top += item.height + SPACE;
    }
  }
}

const turn = (a: Point, b: Point, c: Point) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
export const cross = (a: Point, b: Point, c: Point, d: Point): boolean => turn(a, b, c) !== turn(a, b, d) && turn(c, d, a) !== turn(c, d, b);

/** Coloca un lado; si dos líneas se cruzan, intercambia sus lugares. */
function settle(items: Outside[], edge: number, height: number): void {
  items.sort((a, b) => a.to[1] - b.to[1]);
  stack(items, height);
  for (let round = 0; round < items.length ** 2; round++) {
    const pair = items.flatMap((a, i) => items.slice(i + 1).map((b, j) => [i, i + 1 + j, a, b] as const)).find(([, , a, b]) => cross([edge, a.y], a.to, [edge, b.y], b.to));
    if (!pair) return;
    const [i, j, a, b] = pair;
    [items[i], items[j]] = [b, a];
    stack(items, height);
  }
}

const GAP = 26;

export function placeLabels(shapes: readonly MapShape[], viewport: Size): PlacedMap {
  const box = boxAround(shapes.map((shape) => shape.box));
  const size = viewport.width < 420 ? 12 : 13;
  const tall = (items: Outside[]) => items.reduce((sum, item) => sum + item.height + SPACE, 0);
  const wide = (items: Outside[]) => Math.max(0, ...items.flatMap((item) => item.lines.map((line) => textWidth(line) * size)));

  /** A cierta escala: qué nombres entran en su municipio, cuáles van a la izquierda o a la derecha y si caben. */
  const attempt = (unit: number, widest: number) => {
    const inside: PlacedLabel[] = [];
    const outside: Outside[] = [];
    // De momento, en px desde la esquina del mapa.
    const at = (x: number, y: number): Point => [(x - box.x) / unit, (y - box.y) / unit];
    for (const { id, name, ring, x, y } of shapes) {
      const label = labelFor(name, ring, unit);
      if (label) {
        const [left, top] = at(label.x, label.y);
        inside.push({ id, lines: label.lines, size: label.size, x: left, y: top, side: "inside" });
      } else {
        const lines = wrapName(name, widest, size);
        outside.push({ id, lines, size, to: at(x, y), height: lines.length * size * LINE, y: 0 });
      }
    }
    outside.sort((a, b) => a.to[0] - b.to[0]);
    const drawn = { width: box.width / unit, height: box.height / unit };
    let cut = outside.filter((item) => item.to[0] < drawn.width / 2).length;
    while (cut > 0 && tall(outside.slice(0, cut)) > viewport.height) cut--;
    while (cut < outside.length && tall(outside.slice(cut)) > viewport.height && tall(outside.slice(0, cut + 1)) <= viewport.height) cut++;
    const sides = [outside.slice(0, cut), outside.slice(cut)] as const;
    const margins = sides.map((items) => items.length ? wide(items) + GAP : 4) as [number, number];
    const fits = drawn.width + margins[0] + margins[1] <= viewport.width && sides.every((items) => tall(items) <= viewport.height);
    return { unit, inside, sides, margins, drawn, fits };
  };

  /* El mapa más grande en el que caben todos los nombres; líneas más cortas le dejan más sitio. */
  const largest = Math.max(box.width / (viewport.width - 8), box.height / (viewport.height - 12), 1e-6);
  const longest = Math.min(104, viewport.width * 0.24);
  let result = attempt(largest, longest);
  for (let step = 0; !result.fits && step < 30; step++) {
    result = attempt(largest * 1.04 ** step, longest);
    if (!result.fits && result.sides.flat().length > 6) result = attempt(result.unit, Math.min(longest, 76));
  }

  /* Arriba, bajando solo lo que pidan los nombres de los lados. */
  const { unit, drawn, margins } = result;
  const top = Math.max(6, Math.min((Math.max(...result.sides.map(tall)) - drawn.height) / 2, (viewport.height - drawn.height) / 2));
  const left = margins[0] + Math.max(0, viewport.width - margins[0] - margins[1] - drawn.width) / 2;
  const camera = { x: box.x - left * unit, y: box.y - top * unit, width: viewport.width * unit, height: viewport.height * unit };
  for (const item of result.inside) { item.x += left; item.y += top; }
  for (const item of result.sides.flat()) item.to = [item.to[0] + left, item.to[1] + top];

  const labels = [...result.inside];
  for (const [index, side] of (["left", "right"] as const).entries()) {
    const items = [...result.sides[index]!];
    if (!items.length) continue;
    // Pegados al mapa, sin salir del visor.
    const x = index ? Math.min(left + drawn.width + 14, viewport.width - wide(items) - 8) : Math.max(left - 14, wide(items) + 8);
    settle(items, x, viewport.height);
    labels.push(...items.map(({ id, lines, size: own, to, y }) => ({ id, lines, size: own, to, x, y, side })));
  }
  return { camera, labels, height: Math.ceil(Math.max(top + drawn.height + 6, ...labels.map((item) => item.y + item.lines.length * item.size * LINE / 2))) };
}

/** La parte de un contorno que queda dentro de un recuadro. */
export function clipRing(ring: readonly Point[], { x, y, width, height }: Box): Point[] {
  const sides: [axis: 0 | 1, limit: number, sign: 1 | -1][] = [[0, x, 1], [0, x + width, -1], [1, y, 1], [1, y + height, -1]];
  return sides.reduce<Point[]>((points, [axis, limit, sign]) => points.flatMap((point, index) => {
    const last = points.at(index - 1)!;
    const [now, before] = [(point[axis] - limit) * sign, (last[axis] - limit) * sign];
    const part = before / (before - now);
    const edge: Point[] = now >= 0 !== before >= 0 ? [[last[0] + (point[0] - last[0]) * part, last[1] + (point[1] - last[1]) * part]] : [];
    return now >= 0 ? [...edge, point] : edge;
  }), [...ring]);
}

const contains = (ring: readonly Point[], [x, y]: Point): boolean => ring.reduce((inside, [ax, ay], index) => {
  const [bx, by] = ring.at(index - 1)!;
  return (ay > y) !== (by > y) && x < bx + (y - by) / (ay - by) * (ax - bx) ? !inside : inside;
}, false);

/** Franja del borde donde el mapa se desvanece: ahí no van nombres. */
export const FADE = 40;

/** Un municipio al centro y grande, con sus vecinos alrededor hasta donde alcance el visor. */
export function placeFocus(shapes: readonly MapShape[], id: number, viewport: Size): PlacedMap {
  const own = shapes.find((shape) => shape.id === id)!;
  const { width, height } = viewport;
  const camera = cameraFor(own.box, viewport, { x: width * 0.17, y: height * 0.17, width: width * 0.66, height: height * 0.66 });
  const unit = camera.width / width;
  const clear: Box = { x: camera.x + FADE * unit, y: camera.y + FADE * unit, width: camera.width - 2 * FADE * unit, height: camera.height - 2 * FADE * unit };
  const labels: PlacedLabel[] = [];
  const extent = (item: PlacedLabel) => {
    const [half, tall] = [Math.max(...item.lines.map(textWidth)) * item.size / 2 + 3, item.lines.length * item.size * LINE / 2 + 2];
    return { left: item.x - half, right: item.x + half, top: item.y - tall, bottom: item.y + tall };
  };
  const free = (item: PlacedLabel) => {
    const a = extent(item);
    if (a.left < 4 || a.right > width - 4 || a.top < 4 || a.bottom > height - 4) return false;
    if (labels.some((other) => { const b = extent(other); return !other.quiet && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; })) return false;
    // Tampoco sobre el municipio de la página, que va en azul.
    return item.id === id || [0, 0.25, 0.5, 0.75, 1].every((part) => [a.top, item.y, a.bottom].every((y) => !contains(own.ring, [camera.x + (a.left + (a.right - a.left) * part) * unit, camera.y + y * unit])));
  };
  const at = (shape: MapShape, x: number, y: number) => ({ id: shape.id, x: (x - camera.x) / unit, y: (y - camera.y) / unit, side: "inside" as const });
  // Primero los que caben en su municipio; los demás buscan lugar entre ellos.
  const loose: [MapShape, Point[]][] = [];
  for (const shape of shapes) {
    const ring = clipRing(shape.ring, clear);
    const fit = ring.length > 2 ? labelFor(shape.name, ring, unit) : undefined;
    if (fit) labels.push({ ...at(shape, fit.x, fit.y), lines: fit.lines, size: fit.size });
    else if (ring.length > 2) loose.push([shape, ring]);
  }
  for (const [shape, ring] of loose.sort(([a], [b]) => Number(b === own) - Number(a === own))) {
    const spot = widestSpot(ring, unit);
    if (!spot) continue;
    const small = { ...at(shape, spot.x, spot.y), lines: wrapName(shape.name, 90, 12), size: 12 };
    const place = [0, -14, 14, -28, 28].map((move) => ({ ...small, y: small.y + move })).find(free);
    const [x, y] = [Math.max, Math.min].reduce(([left, top], pick, index) => {
      const box = extent({ ...small, x: 0, y: 0 });
      return [pick(left!, index ? width - 4 - box.right : 4 - box.left), pick(top!, index ? height - 4 - box.bottom : 4 - box.top)];
    }, [small.x, small.y]) as [number, number];
    labels.push(place ?? { ...small, x, y, quiet: true });
  }
  return { camera, labels, height };
}
