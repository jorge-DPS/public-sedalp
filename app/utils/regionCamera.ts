/** Encuadre de los mapas y lugar de los nombres. Unidades: las del lienzo del mapa, salvo donde dice px. */
export interface Box { x: number; y: number; width: number; height: number }
export interface Size { width: number; height: number }
type Point = readonly [number, number];

/** Encuadre que ajusta `box` dentro de una zona del visor dada en px, centrado o pegado a su izquierda. */
export function cameraFor(box: Box, viewport: Size, zone: Box, align: "left" | "center" = "center"): Box {
  const unit = Math.max(box.width / Math.max(1, zone.width), box.height / Math.max(1, zone.height), 1e-6);
  const left = align === "left" ? zone.x : zone.x + (zone.width - box.width / unit) / 2;
  return {
    x: box.x - left * unit,
    y: box.y + box.height / 2 - (zone.y + zone.height / 2) * unit,
    width: viewport.width * unit,
    height: viewport.height * unit,
  };
}

/** El menor recuadro que contiene a varios. */
export function boxAround(boxes: readonly Box[]): Box {
  const [x, y] = [Math.min(...boxes.map((box) => box.x)), Math.min(...boxes.map((box) => box.y))];
  return { x, y, width: Math.max(...boxes.map((box) => box.x + box.width)) - x, height: Math.max(...boxes.map((box) => box.y + box.height)) - y };
}

/** Entrada y salida suaves (0 a 1). */
export const easeInOut = (t: number): number => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;

/** Encuadre intermedio: el tamaño cambia en escala logarítmica y la posición lo acompaña, así el acercamiento se siente parejo. */
export function blendCamera(from: Box, to: Box, t: number): Box {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const height = from.height * (to.height / from.height) ** t;
  const part = from.height === to.height ? t : (from.height - height) / (from.height - to.height);
  const mix = (a: number, b: number) => a + (b - a) * part;
  return { x: mix(from.x, to.x), y: mix(from.y, to.y), width: mix(from.width, to.width), height };
}

/** Avance (0 a 1) dentro de un tramo del recorrido. */
export const during = (t: number, start: number, end: number): number => Math.min(1, Math.max(0, (t - start) / (end - start)));

/** Tramos interiores del contorno a una altura. */
function cutsAt(ring: readonly Point[], y: number): [number, number][] {
  const cuts = ring.flatMap(([x, py], index) => {
    const [lastX, lastY] = ring.at(index - 1)!;
    return (py > y) !== (lastY > y) ? [lastX + (y - lastY) / (py - lastY) * (x - lastX)] : [];
  }).sort((a, b) => a - b);
  return Array.from({ length: Math.floor(cuts.length / 2) }, (_, index) => [cuts[index * 2]!, cuts[index * 2 + 1]!]);
}

/** Tramos interiores en filas parejas de arriba abajo. Se calculan una vez por contorno y sirven para cualquier escala. */
const ROWS = 120;
interface Rows { top: number; step: number; spans: [number, number][][] }
const known = new WeakMap<readonly Point[], Rows>();
function rowsOf(ring: readonly Point[]): Rows {
  let rows = known.get(ring);
  if (!rows) {
    const ys = ring.map((point) => point[1]);
    const top = Math.min(...ys);
    const step = (Math.max(...ys) - top) / ROWS;
    // Media fila de desfase: nunca justo sobre un vértice de la cuadrícula.
    rows = { top, step, spans: Array.from({ length: ROWS }, (_, index) => cutsAt(ring, top + (index + 0.5) * step + 1e-4)) };
    known.set(ring, rows);
  }
  return rows;
}

/** El hueco más ancho del contorno para un texto de cierto alto. */
export function widestSpot(ring: readonly Point[], textHeight: number): { x: number; y: number; width: number } | undefined {
  const { top, step, spans } = rowsOf(ring);
  const half = Math.ceil(textHeight / 2 / step);
  let best: { x: number; y: number; width: number } | undefined;
  for (let row = half; row < ROWS - half; row += 3) {
    for (const [a, b] of spans[row]!) {
      if (b - a <= (best?.width ?? 0)) continue;
      // El texto ocupa alto: se estrecha con lo que haya arriba y abajo del mismo tramo.
      let [left, right] = [a, b];
      for (let near = row - half; near <= row + half && right > left; near++) {
        const span = spans[near]!.find(([start, end]) => start < (a + b) / 2 && end > (a + b) / 2);
        [left, right] = span ? [Math.max(left, span[0]), Math.min(right, span[1])] : [0, 0];
      }
      if (right - left > (best?.width ?? 0)) best = { x: (left + right) / 2, y: top + (row + 0.5) * step, width: right - left };
    }
  }
  return best;
}

export interface MapLabel { x: number; y: number; lines: string[]; size: number }
/** Ancho aproximado de un texto en Poppins SemiBold, en veces el tamaño de letra. */
export const textWidth = (text: string) => 1.03 * [...text].reduce((sum, letter) => sum + (/[mw]/i.test(letter) ? 0.95 : /[ijlftrI.,'() ]/.test(letter) ? 0.36 : /\p{Lu}/u.test(letter) ? 0.72 : 0.62), 0);

/** Nombre dentro del contorno, en una o dos líneas de 12 a 17 px; sin resultado si no cabe. `unit` son unidades por px. */
export function labelFor(name: string, ring: readonly Point[], unit: number): MapLabel | undefined {
  const words = name.split(" ");
  const splits = words.slice(1).map((_, index) => [words.slice(0, index + 1).join(" "), words.slice(index + 1).join(" ")]);
  const longest = (lines: string[]) => Math.max(...lines.map(textWidth));
  const two = splits.sort((a, b) => longest(a) - longest(b))[0];
  let best: MapLabel | undefined;
  for (const lines of two ? [[name], two] : [[name]]) for (let size = 17; size >= 12; size--) {
    if (best && (best.size >= 14 || size <= best.size)) break;
    const spot = widestSpot(ring, size * 1.2 * lines.length * unit);
    if (spot && spot.width / unit - 7 >= longest(lines) * size) { best = { x: spot.x, y: spot.y, lines, size }; break; }
  }
  return best;
}

/** Si un punto cae dentro de un triángulo: sirve para saber si el cursor va camino del recuadro. */
export function insideTriangle([x, y]: Point, a: Point, b: Point, c: Point): boolean {
  const side = (from: Point, to: Point) => (to[0] - from[0]) * (y - from[1]) - (to[1] - from[1]) * (x - from[0]);
  const sides = [side(a, b), side(b, c), side(c, a)];
  return sides.every((value) => value >= 0) || sides.every((value) => value <= 0);
}
