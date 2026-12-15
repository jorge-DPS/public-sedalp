/** Formato boliviano y reglas comunes del dashboard SIMRED. */

const millions = new Intl.NumberFormat("es-BO", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: "always" });
const millionsShort = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 0, useGrouping: "always" });
const integer = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 0, useGrouping: "always" });

/** Bolivianos a millones con un decimal: 1.374,0 */
export function mmBs(bob: number): string {
  return millions.format(bob / 1_000_000);
}

/** Millones sin decimales, para etiquetas de barras cuando el valor es grande. */
export function mmBsShort(bob: number): string {
  const value = bob / 1_000_000;
  return value >= 100 ? millionsShort.format(value) : millions.format(value);
}

export function count(value: number): string {
  return integer.format(value);
}

/** Porcentaje entero; «<1» cuando es mayor que cero y menor que 1. */
export function percent(part: number, total: number): string {
  if (!(total > 0)) return "0";
  const value = (part / total) * 100;
  if (value > 0 && value < 1) return "<1";
  return integer.format(Math.round(value));
}

export function ratio(part: number, total: number): number {
  return total > 0 ? Math.min(1, Math.max(0, part / total)) : 0;
}

export function bob(value: string | null | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export type TrafficLight = "green" | "amber" | "red";

/**
 * Semáforo de avance. Verde si 2 de cada 3 proyectos o más están en ejecución
 * o concluidos; ámbar entre 40 % y 2 de cada 3; rojo por debajo de 40 %.
 */
export function advanceLight(advancing: number, total: number): TrafficLight | undefined {
  if (!(total > 0)) return undefined;
  const share = advancing / total;
  if (share >= 2 / 3) return "green";
  if (share >= 0.4) return "amber";
  return "red";
}

export const lightLabel: Record<TrafficLight, string> = {
  green: "avance alto",
  amber: "avance medio",
  red: "avance bajo",
};

/** «REGIÓN ALTIPLANO NORTE» → «Altiplano Norte». */
export function regionShortName(name: string): string {
  return titleCase(name).replace(/^Región\s+/i, "");
}

export function titleCase(name: string): string {
  if (name !== name.toLocaleUpperCase("es-BO")) return name;
  const lower = new Set(["de", "del", "la", "las", "los", "y", "e"]);
  return name.toLocaleLowerCase("es-BO").replace(/\p{L}+/gu, (word, offset: number) =>
    offset > 0 && lower.has(word) ? word : word.charAt(0).toLocaleUpperCase("es-BO") + word.slice(1));
}

/** Siglas para el marcador de región: «Altiplano Norte» → «AN». */
export function initials(name: string): string {
  return regionShortName(name).split(/\s+/).filter((word) => /^\p{Lu}/u.test(word)).map((word) => word[0]).join("").slice(0, 3);
}

/** Etiqueta corta para ejes: «Valles Interandinos Norte» → «V. Int. Norte». */
export function axisLabel(name: string): string {
  return name.replace(/^Valles Interandinos/, "V. Int.").replace(/^Puerto /, "Pto. ").replace(/^Santiago /, "Stgo. ").replace(/^San Pedro de /, "S.P. ");
}

/** Escala verde de cuatro clases para la coropleta y las barras de una temática. */
export const greenScale = ["#D5E6DA", "#97BFA3", "#548B68", "#22513A"] as const;
export const noDataColor = "#E4E2DA";

export interface Classes {
  breaks: [number, number, number];
  labels: [string, string, string, string];
}

function niceStep(value: number): number {
  if (!(value > 0)) return 1;
  const exponent = 10 ** Math.floor(Math.log10(value));
  const fraction = value / exponent;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * exponent;
}

/** Cuatro clases de igual amplitud redondeada, en MM Bs. */
export function classesFor(valuesBob: readonly number[]): Classes {
  const max = Math.max(0, ...valuesBob) / 1_000_000;
  const step = niceStep(max / 4);
  const breaks: [number, number, number] = [step, step * 2, step * 3];
  const f = (v: number) => millionsShort.format(v);
  return {
    breaks,
    labels: [`menos de ${f(step)}`, `${f(step)} a ${f(step * 2)}`, `${f(step * 2)} a ${f(step * 3)}`, `más de ${f(step * 3)}`],
  };
}

export function classColor(bobValue: number, classes: Classes): string {
  if (!(bobValue > 0)) return noDataColor;
  const value = bobValue / 1_000_000;
  const index = classes.breaks.findIndex((limit) => value < limit);
  return greenScale[index === -1 ? 3 : index] ?? greenScale[3];
}
