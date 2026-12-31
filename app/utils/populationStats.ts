/**
 * Cálculos y textos de la población departamental.
 * Cada frase con una conclusión se elige con los datos publicados; si dejan de cumplirse, queda una frase neutra.
 */
import type { Population } from "~/composables/usePopulation";
import { fractionWords } from "./departmentStats.ts";
import { regionShortName } from "./simredFormat.ts";

export type Census = Population["censuses"][number];
type Area = "urban" | "rural";
const AREAS: Area[] = ["urban", "rural"];

const formatter = (digits: number) => new Intl.NumberFormat("es-BO", { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: "always" });
const integer = formatter(0);
const one = formatter(1);
const two = formatter(2);
const people = (value: number): string => integer.format(Math.abs(value));
/** «12,2 %». */
export const share = (value: number): string => `${one.format(value)}\u00a0%`;
const part = (value: number, total: number): number => total > 0 ? value / total * 100 : 0;

export interface TrendPoint { year: number; value: number; label: string }
const trend = (censuses: readonly Census[], read: (census: Census) => number, label: (value: number) => string): TrendPoint[] =>
  censuses.map((census) => ({ year: census.year, value: read(census), label: label(read(census)) }));
const inMillions = (value: number): string => `${two.format(value / 1_000_000)} M`;
/** Marcas de un eje: «0», «500», «800 mil», «2,0 M». */
export const inUnits = (value: number): string => value >= 1_000_000 ? `${one.format(value / 1_000_000)} M` : value >= 1000 ? inThousands(value) : integer.format(value);
/** Eje desde cero con marcas de 1, 2 o 5 y sitio para la cifra del punto más alto. */
export function axisFrom(highest: number): { max: number; ticks: number } {
  const room = Math.max(1, highest) * 1.1;
  const power = 10 ** Math.floor(Math.log10(room / 8));
  const step = Math.max(1, [1, 2, 5, 10].map((item) => item * power).find((item) => item >= room / 8)!);
  const ticks = Math.ceil(room / step);
  return { max: ticks * step, ticks };
}
const inThousands = (value: number): string => `${integer.format(value / 1000)} mil`;

export interface Indicator { value: string; label: string; points: TrendPoint[]; note: string }
export interface Bar { value: number; text: string; detail: string }
/** Un grupo de columnas: una por cada serie, en el mismo orden. */
export interface BarGroup { label: string; bars: Bar[] }
export interface ShareText { part: number; title: string; text: string }

const working = (census: Census): number => part(census.age_groups.find((item) => item.group === "15-64")?.population ?? 0, census.population);
const sinceText = (now: number, before: number, year: number, noun = ""): string =>
  now === before ? `igual que en ${year}` : `${people(now - before)}${noun} ${now > before ? "más" : "menos"} que en ${year}`;
const always = (values: readonly number[], test: (now: number, before: number) => boolean): boolean =>
  values.length > 1 && values.slice(1).every((value, index) => test(value, values[index]!));

/** Total del departamento y su evolución. */
export function totalIndicator(censuses: readonly Census[]): Indicator {
  const first = censuses[0]!;
  const last = censuses.at(-1)!;
  return {
    value: integer.format(last.population), label: `personas viven en el departamento, según el Censo ${last.year}`,
    points: trend(censuses, (census) => census.population, inMillions),
    note: last.population === first.population ? `Hoy hay las mismas personas que en ${first.year}.` : `Hoy hay ${sinceText(last.population, first.population, first.year, " personas")}.`,
  };
}

/* Urbana y rural */
export function cityShare({ areas, population }: Census): ShareText {
  const urban = Math.round(part(areas.urban.population, population));
  return { part: part(areas.urban.population, population), title: "vive en área urbana", text: `De cada 100 personas, ${urban} viven en el área urbana y ${100 - urban} en el área rural.` };
}

export function areaIndicators(censuses: readonly Census[]): Indicator[] {
  const last = censuses.at(-1)!;
  const before = censuses.at(-2)!;
  const rural = last.areas.rural.population;
  const closer = last.urban_per_rural > 1 && last.urban_per_rural < before.urban_per_rural;
  return [
    {
      value: integer.format(rural), label: "personas viven en el área rural", points: trend(censuses, (census) => census.areas.rural.population, inMillions),
      note: `Son ${sinceText(rural, before.areas.rural.population, before.year)}.`,
    },
    {
      value: two.format(last.urban_per_rural), label: "habitantes urbanos por cada habitante rural", points: trend(censuses, (census) => census.urban_per_rural, two.format),
      note: closer ? `La población urbana es mayoría, pero la distancia bajó desde ${before.year}.` : `En ${before.year} eran ${two.format(before.urban_per_rural)}.`,
    },
  ];
}

/** Habitantes que ganó cada área entre un censo y el siguiente. */
export const addedGroups = (censuses: readonly Census[]): BarGroup[] => censuses.slice(1).map((to, index) => {
  const from = censuses[index]!;
  return {
    label: `${from.year} a ${to.year}`,
    bars: (["urban", "rural"] as const).map((area) => {
      const value = to.areas[area].population - from.areas[area].population;
      const text = `${value < 0 ? "−" : ""}${people(value)}`;
      return { value, text, detail: `${text} personas` };
    }),
  };
});

export function addedNote(censuses: readonly Census[]): string {
  const groups = addedGroups(censuses).map(({ bars }) => ({ urban: bars[0]!.value, rural: bars[1]!.value }));
  const last = groups.at(-1);
  const before = groups.at(-2);
  if (!last || last.urban <= 0 || last.rural <= 0) return "Diferencia de habitantes entre un censo y el siguiente.";
  const year = censuses.at(-2)!.year;
  const rural = Math.round(part(last.rural, last.urban + last.rural));
  return before && before.urban > before.rural && last.rural > last.urban
    ? `Antes crecía más el área urbana. Desde ${year} el área rural sumó más gente: ${rural} de cada 100 nuevos habitantes son rurales.`
    : `Desde ${year}, ${rural} de cada 100 nuevos habitantes son del área rural.`;
}

/** Parte de la población que vive en cada área, en cada censo. */
export const areaGroups = (censuses: readonly Census[]): BarGroup[] => censuses.map(({ year, areas, population }) => ({
  label: String(year), bars: AREAS.map((area) => ({ value: part(areas[area].population, population), text: share(part(areas[area].population, population)), detail: `${share(part(areas[area].population, population))} (${integer.format(areas[area].population)} personas)` })),
}));

export function areaNote(censuses: readonly Census[]): string {
  const [now, before] = [censuses.at(-1)!, censuses.at(-2)!];
  const [last, past] = [now, before].map((census) => part(census.areas.rural.population, census.population)) as [number, number];
  return `La población rural es el ${share(last)} del total; en ${before.year} era el ${share(past)}.`;
}

/* Matriz: cantidad, tasa y porcentaje */
export interface MatrixCell { year: number; count: number; /** Tasa media anual desde el censo anterior, en %. Sin dato en el primer censo o si antes no había habitantes. */ rate?: number; share?: number }
export interface MatrixRow { label: string; cells: MatrixCell[] }
interface MatrixPoint { year: number; date: string; values: number[] }

/** Crecimiento medio anual geométrico entre dos fechas censales. */
export function annualRate(from: number, to: number, start: string, end: string): number | undefined {
  const years = (Date.parse(end) - Date.parse(start)) / 86_400_000 / 365.25;
  return from > 0 && to > 0 && years > 0 ? ((to / from) ** (1 / years) - 1) * 100 : undefined;
}

/** Una fila por parte y, al final, su total. */
export const matrixRows = (labels: readonly string[], points: readonly MatrixPoint[]): MatrixRow[] => {
  const totals = points.map(({ values }) => values.reduce((sum, value) => sum + value, 0));
  const row = (label: string, read: (point: MatrixPoint, index: number) => number): MatrixRow => ({
    label,
    cells: points.map((point, index) => {
      const count = read(point, index);
      const before = points[index - 1];
      return { year: point.year, count, rate: before && annualRate(read(before, index - 1), count, before.date, point.date), share: totals[index]! > 0 ? count / totals[index]! * 100 : undefined };
    }),
  });
  return [...labels.map((label, item) => row(label, (point) => point.values[item]!)), row("Total", (_point, index) => totals[index]!)];
};

export const areaMatrix = (censuses: readonly Census[]): MatrixRow[] =>
  matrixRows(["Urbana", "Rural"], censuses.map(({ year, reference_date: date, areas }) => ({ year, date, values: AREAS.map((area) => areas[area].population) })));
export const sexMatrix = (censuses: readonly Census[]): MatrixRow[] =>
  matrixRows(["Hombres", "Mujeres"], censuses.map(({ year, reference_date: date, profile }) => ({ year, date, values: [profile.total.men, profile.total.women] })));

/** Las filas de la matriz por área en el orden de las líneas: total, urbana y rural. */
export const growthLines = (rows: readonly MatrixRow[]): MatrixRow[] => [...rows.slice(-1), ...rows.slice(0, -1)];

/** Cantidad, tasa y porcentaje de un punto. */
export function pointLines(cells: readonly MatrixCell[], index: number): string[] {
  const { count, rate, share: percentage } = cells[index]!;
  const before = cells[index - 1];
  return [
    `Tasa anual: ${rate !== undefined ? share(rate) : before ? "no se calcula" : "sin dato"}`,
    `Cantidad: ${integer.format(count)}`,
    `Porcentaje: ${percentage === undefined ? "sin dato" : share(percentage)}`,
  ];
}

/** Qué cifras se escriben sobre los puntos de un censo: la que quedaría encima de otra anterior de la lista se oculta. */
export const freeLabels = (values: readonly number[], max: number): boolean[] => {
  const placed: number[] = [];
  return values.map((value) => {
    const free = placed.every((other) => Math.abs(value - other) >= max * 0.085);
    if (free) placed.push(value);
    return free;
  });
};

/* Variación entre censos */
export interface Variation { period: string; from: number; to: number; amount: number; /** Sin dato si antes no había habitantes. */ part?: number; whole: boolean }
export interface VariationRow { label: string; cells: Variation[] }
/** Diferencia de habitantes entre cada censo y el siguiente y, con más de dos censos, entre el primero y el último. */
export const variationRows = (rows: readonly MatrixRow[]): VariationRow[] => rows.map(({ label, cells }) => {
  const between = (from: MatrixCell, to: MatrixCell, whole: boolean): Variation => ({
    period: `${from.year} a ${to.year}`, from: from.count, to: to.count, amount: to.count - from.count, part: from.count > 0 ? (to.count / from.count - 1) * 100 : undefined, whole,
  });
  const steps = cells.slice(1).map((cell, index) => between(cells[index]!, cell, false));
  return { label, cells: steps.length > 1 ? [...steps, between(cells[0]!, cells.at(-1)!, true)] : steps };
});
/** «+262.002», «−26.825». */
export const signed = (value: number, digits: 0 | 1 | 2 = 0): string => `${value > 0 ? "+" : value < 0 ? "−" : ""}${[integer, one, two][digits]!.format(Math.abs(value))}`;

/** Los habitantes del último censo frente al anterior. */
export function totalSentence(censuses: readonly Census[]): string {
  const last = censuses.at(-1)!;
  const before = censuses.at(-2)!;
  const rate = areaMatrix(censuses).at(-1)!.cells.at(-1)!.rate;
  const change = last.population === before.population ? `Son las mismas que en ${before.year}` : `Son ${sinceText(last.population, before.population, before.year)}`;
  return `personas en ${last.year}. ${change}${rate === undefined ? "" : `, una tasa de ${share(rate).replace("-", "−")} anual`}.`;
}

/** Tasa media anual de cada área entre los dos últimos censos y su cambio. */
export function growthIndicators(censuses: readonly Census[]): Indicator[] {
  const last = censuses.at(-1)!;
  const before = censuses.at(-2)!;
  return areaMatrix(censuses).flatMap(({ label, cells }) => {
    const points = cells.flatMap(({ year, rate }) => rate === undefined ? [] : [{ year, value: rate, label: share(rate) }]);
    const [past, now] = points.slice(-2);
    if (!past || !now) return [];
    const who = label === "Total" ? "la población total" : `la población ${label.toLowerCase()}`;
    return [{ value: share(now.value), label: `creció cada año ${who} entre ${before.year} y ${last.year}`, points, note: `En el período anterior fue ${share(past.value)}.` }];
  });
}

/* Municipios */
export interface MunicipalRow { id: number; name: string; region: number | null; matrix: MatrixRow[] }
/** Los municipios con dato en todos los censos. */
export function municipalRows(municipalities: Population["municipalities"] = [], censuses: readonly Census[]): MunicipalRow[] {
  return municipalities.flatMap(({ id, name, region_id: region, censuses: own }) => {
    const points = censuses.flatMap(({ year, reference_date: date }) => {
      const found = own.find((item) => item.year === year);
      return found ? [{ year, date, values: [found.urban, found.rural] }] : [];
    });
    return points.length && points.length === censuses.length ? [{ id, name, region, matrix: matrixRows(["Urbana", "Rural"], points) }] : [];
  });
}

/** Sin mayúsculas ni tildes, para buscar por nombre. */
export const plain = (text: string): string => text.trim().normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es-BO");

export type MunicipalYear = MunicipalRow & { urban: MatrixCell; rural: MatrixCell };
/** Los municipios en un censo, del más urbano al menos urbano. */
export const municipalYear = (rows: readonly MunicipalRow[], year: number): MunicipalYear[] => rows.map((row) => {
  const [urban, rural] = row.matrix.map(({ cells }) => cells.find((cell) => cell.year === year)!) as [MatrixCell, MatrixCell];
  return { ...row, urban, rural };
}).sort((a, b) => (b.urban.share ?? 0) - (a.urban.share ?? 0) || a.name.localeCompare(b.name, "es-BO"));

export function municipalNote(rows: readonly MunicipalYear[]): string {
  const mostly = rows.filter((row) => (row.urban.share ?? 0) > 50).length;
  const none = rows.filter((row) => row.urban.count === 0).length;
  return `Municipios con mayoría de población urbana: ${mostly} de ${rows.length}. Sin población urbana: ${none}.`;
}

/** «Nuestra Señora de La Paz» → «La Paz», como se lo conoce. */
export const municipalName = (name: string): string => name.replace(/^Nuestra Señora de /, "");
/** Los municipios con más habitantes urbanos en un censo. */
export const mostUrban = (rows: readonly MunicipalYear[], limit: number): MunicipalYear[] => rows.filter((row) => row.urban.count > 0).sort((a, b) => b.urban.count - a.urban.count).slice(0, limit);
/** Los más poblados en un censo; el destacado entra siempre. */
export function mostPeopled(rows: readonly MunicipalYear[], limit: number, current?: number): MunicipalYear[] {
  const sorted = [...rows].sort((a, b) => b.urban.count + b.rural.count - a.urban.count - a.rural.count);
  const top = sorted.slice(0, limit);
  const own = sorted.find((row) => row.id === current);
  return own && !top.includes(own) ? [...top.slice(0, -1), own] : top;
}
export function municipalCounts(rows: readonly MunicipalYear[]): { value: number; text: string }[] {
  const some = rows.filter((row) => row.urban.count > 0).length;
  const mostly = rows.filter((row) => (row.urban.share ?? 0) > 50).length;
  const none = rows.length - some;
  return [
    { value: some, text: `de ${rows.length} municipios ${some === 1 ? "tiene" : "tienen"} población urbana` },
    { value: mostly, text: `${mostly === 1 ? "tiene" : "tienen"} mayoría urbana` },
    { value: none, text: none === 1 ? "es solo rural" : "son solo rurales" },
  ];
}

/* Hombres y mujeres */
export function womenShare({ profile }: Census): ShareText {
  const value = part(profile.total.women, profile.total.women + profile.total.men);
  return { part: value, title: "son mujeres", text: Math.abs(value - 50) <= 1 ? "Mujeres y hombres son casi la mitad cada uno." : `Los hombres son el ${share(100 - value)}.` };
}

const PLACES = { urban: { place: "En el área urbana", area: "urbana" }, rural: { place: "En el área rural", area: "rural" } } as const;

export const sexIndicators = (censuses: readonly Census[]): Indicator[] => AREAS.map((area) => {
  const { women_per_100_men: value, women, men } = censuses.at(-1)!.profile[area];
  return {
    value: one.format(value), label: `mujeres por cada 100 hombres en el área ${PLACES[area].area}`, points: trend(censuses, (census) => census.profile[area].women_per_100_men, one.format),
    note: `${PLACES[area].place} hay ${women === men ? "tantas mujeres como hombres" : women > men ? "más mujeres que hombres" : "más hombres que mujeres"}.`,
  };
});

export const sexGroups = ({ profile }: Census): BarGroup[] => AREAS.map((area) => {
  const { women, men } = profile[area];
  return { label: `Área ${PLACES[area].area}`, bars: [men, women].map((value) => ({ value, text: integer.format(value), detail: `${integer.format(value)} (${share(part(value, women + men))})` })) };
});

export const sexNote = ({ profile }: Census): string => AREAS.map((area) => {
  const { women, men } = profile[area];
  const [more, fewer] = women > men ? ["mujeres", "hombres"] : ["hombres", "mujeres"];
  return `${PLACES[area].place} hay ${women === men ? "tantas mujeres como hombres" : `${people(women - men)} ${more} más que ${fewer}`}.`;
}).join(" ");

/* Edades */
export const olderShare = ({ profile }: Census): ShareText => ({
  part: profile.total.aged_60_plus_percentage, title: "tiene 60 años o más",
  text: `En el área rural son ${Math.round(profile.rural.aged_60_plus_percentage)}\u00a0%; en la urbana, ${Math.round(profile.urban.aged_60_plus_percentage)}\u00a0%.`,
});

export function ageIndicators(censuses: readonly Census[]): Indicator[] {
  const first = censuses[0]!;
  const last = censuses.at(-1)!;
  const before = censuses.at(-2)!;
  const children = last.profile.total.aged_0_4;
  const older = censuses.map((census) => census.profile.total.aged_60_plus_percentage);
  const was = `en ${first.year} era ${share(older[0]!)}.`;
  return [
    { value: integer.format(children), label: "niñas y niños de 0 a 4 años", points: trend(censuses, (census) => census.profile.total.aged_0_4, inThousands), note: `Son ${sinceText(children, before.profile.total.aged_0_4, before.year)}.` },
    {
      value: share(older.at(-1)!), label: "de la población tiene 60 años o más", points: trend(censuses, (census) => census.profile.total.aged_60_plus_percentage, share),
      note: always(older, (now, past) => now > past) ? `La población envejece: ${was}` : `E${was.slice(1)}`,
    },
  ];
}

export interface PyramidRow { label: string; men: number; women: number; menPart: number; womenPart: number }
/** Los grupos de cinco años publicados, de mayor a menor edad. */
export const pyramidRows = (census: Census): PyramidRow[] => census.age_pyramid.map(({ group, men, women }) => ({
  label: group.replace("-", " a ").replace("+", " o más"), men: men.population, women: women.population,
  menPart: part(men.population, census.population), womenPart: part(women.population, census.population),
})).reverse();

export function pyramidNote(census: Census): string {
  const groups = census.age_pyramid.map((row, index) => ({ index, label: row.group.replace("-", " a "), size: row.men.population + row.women.population }));
  const largest = [...groups].sort((a, b) => b.size - a.size).slice(0, 2).sort((a, b) => a.index - b.index);
  const [base, second, third] = groups;
  if (!base || !second || !third) return "";
  return `${base.size < second.size && base.size < third.size ? "La base es más angosta que los grupos siguientes: hay menos niños pequeños. " : ""}Los grupos más grandes son los de ${largest.map((group) => group.label).join(" y de ")} años.`;
}

export interface PyramidFrame { year: number; rows: PyramidRow[]; note: string }
/** Una pirámide por censo. Solo entran los que publican los mismos grupos de edad que el último: con otros, las barras no se comparan. */
export function pyramidFrames(censuses: readonly Census[]): PyramidFrame[] {
  const groups = (census?: Census): string => census?.age_pyramid.map((row) => row.group).join() ?? "";
  const last = groups(censuses.at(-1));
  return last ? censuses.filter((census) => groups(census) === last).map((census) => ({ year: census.year, rows: pyramidRows(census), note: pyramidNote(census) })) : [];
}

/** Junta en un solo grupo las edades desde `age`: arriba quedan muy pocas personas. */
export const joinOldest = (frames: readonly PyramidFrame[], age: number): PyramidFrame[] => frames.map((frame) => {
  const old = frame.rows.filter((row) => Number.parseInt(row.label) >= age);
  if (old.length < 2) return frame;
  const sum = (read: (row: PyramidRow) => number): number => old.reduce((total, row) => total + read(row), 0);
  const joined: PyramidRow = { label: `${age} o más`, men: sum((row) => row.men), women: sum((row) => row.women), menPart: sum((row) => row.menPart), womenPart: sum((row) => row.womenPart) };
  return { ...frame, rows: [joined, ...frame.rows.filter((row) => !old.includes(row))] };
});

export interface AgeRow { label: string; cells: { year: number; people: number; part: number }[]; /** Puntos porcentuales entre el primer censo y el último. */ change: number }
export const ageRows = (censuses: readonly Census[]): AgeRow[] => (censuses.at(-1)?.age_groups ?? []).flatMap(({ group }) => {
  const cells = censuses.flatMap(({ year, population, age_groups: groups }) => {
    const found = groups.find((item) => item.group === group);
    return found ? [{ year, people: found.population, part: part(found.population, population) }] : [];
  });
  return cells.length === censuses.length ? [{ label: bandLabel(group), cells, change: cells.at(-1)!.part - cells[0]!.part }] : [];
});

export function pyramidLead(censuses: readonly Census[]): string {
  const [children, ...adults] = ageRows(censuses);
  const parts = (row?: AgeRow): number[] => row?.cells.map((cell) => cell.part) ?? [];
  const older = adults.length > 0 && adults.every((row) => always(parts(row), (now, past) => now > past));
  return `Porcentaje de la población por edad y sexo.${always(parts(children), (now, past) => now < past) && older ? " Hay menos niños y más personas adultas en cada censo." : ""}`;
}

/** Qué cambió entre la primera pirámide y la última. */
export function pyramidChange(frames: readonly PyramidFrame[]): string {
  const [first, last] = [frames[0]!, frames.at(-1)!];
  const sum = (frame: PyramidFrame, from: number, to: number): number => frame.rows.filter((row) => Number.parseInt(row.label) >= from && Number.parseInt(row.label) < to).reduce((total, row) => total + row.menPart + row.womenPart, 0);
  const [children, older] = [[0, 5], [60, Infinity]].map(([from, to]) => [sum(first, from!, to!), sum(last, from!, to!)] as const) as [readonly [number, number], readonly [number, number]];
  const lead = children[1] < children[0] && older[1] > older[0] ? "La base se angosta y la parte alta se ensancha: hay menos niños pequeños y más personas mayores. " : "";
  return `${lead}De ${first.year} a ${last.year}, el grupo de 0 a 4 años pasó del ${share(children[0])} al ${share(children[1])} de la población, y el de 60 años o más, del ${share(older[0])} al ${share(older[1])}.`;
}

export const olderGroups = (censuses: readonly Census[]): BarGroup[] => censuses.map(({ year, profile }) => ({
  label: String(year), bars: AREAS.map((area) => ({ value: profile[area].aged_60_plus_percentage, text: share(profile[area].aged_60_plus_percentage), detail: `${share(profile[area].aged_60_plus_percentage)} (${integer.format(profile[area].aged_60_plus)} personas)` })),
}));

export function olderNote(censuses: readonly Census[]): string {
  const grows = AREAS.every((area) => always(censuses.map((census) => census.profile[area].aged_60_plus_percentage), (now, past) => now > past));
  const ruralMore = censuses.every(({ profile }) => profile.rural.aged_60_plus_percentage > profile.urban.aged_60_plus_percentage);
  return grows && ruralMore ? "El envejecimiento avanza en las dos áreas y siempre es mayor en el área rural." : "Parte de la población de cada área que tiene 60 años o más.";
}

/** «0-14» → «0 a 14 años»; «65+» → «65 años o más». */
const bandLabel = (group: string): string => group.endsWith("+") ? `${group.slice(0, -1)} años o más` : `${group.replace("-", " a ")} años`;
/** Los grandes grupos de edad publicados: un grupo de columnas por tramo y una columna por censo. */
export function ageBandGroups(censuses: readonly Census[]): BarGroup[] {
  const bands = censuses.at(-1)?.age_groups.map((item) => item.group) ?? [];
  // Un tramo que falte en algún censo no se puede comparar.
  return bands.filter((band) => censuses.every((census) => census.age_groups.some((item) => item.group === band))).map((band) => ({
    label: bandLabel(band),
    bars: censuses.map((census) => {
      const people = census.age_groups.find((item) => item.group === band)!.population;
      const value = part(people, census.population);
      return { value, text: share(value), detail: `${share(value)} (${integer.format(people)} personas)` };
    }),
  }));
}

export function ageBandNote(censuses: readonly Census[]): string {
  const [first, last] = [ageBandGroups(censuses.slice(0, 1)), ageBandGroups(censuses.slice(-1))];
  const change = (label: string): number => (last.find((item) => item.label === label)?.bars[0]?.value ?? 0) - (first.find((item) => item.label === label)?.bars[0]?.value ?? 0);
  return change("0 a 14 años") < 0 && change("65 años o más") > 0
    ? `Desde ${censuses[0]!.year} baja la parte de niñas, niños y adolescentes de hasta 14 años y sube la de personas de 65 años o más.`
    : "Parte de la población del departamento en cada grupo de edad.";
}

/* Regiones */
export interface RegionRow { id: number; name: string; people: number; urban?: number; rural?: number; growth?: number }
/** Las regiones publicadas, de mayor a menor población. */
export const regionRows = (regions: Population["regions"]): RegionRow[] => regions.map(({ id, name, population, growth, areas }) => ({
  id, name: regionShortName(name), people: population, urban: areas?.urban.population, rural: areas?.rural.population, growth: growth?.percentage ?? undefined,
})).sort((a, b) => b.people - a.people);

export function regionNote(rows: readonly RegionRow[]): string {
  const total = rows.reduce((sum, row) => sum + row.people, 0);
  const top = rows[0];
  return top && top.people > total / 2
    ? `${Math.round(part(top.people, total))} de cada 100 habitantes del departamento viven en la región ${top.name}.`
    : "Habitantes de cada región en el último censo.";
}

/* Trabajo */
export function workingShare(censuses: readonly Census[]): ShareText {
  const now = working(censuses.at(-1)!);
  const words = fractionWords(now / 100) ?? `${Math.round(now)} de cada 100`;
  return { part: now, title: "está en edad de trabajar (15 a 64 años)", text: `${words.replace("Uno", "Una")} personas. En ${censuses[0]!.year} eran ${Math.round(working(censuses[0]!))} de cada 100.` };
}

export const supportIndicator = (censuses: readonly Census[]): Indicator => ({
  value: one.format(censuses.at(-1)!.profile.total.aged_15_64_per_aged_65_plus), label: "personas en edad de trabajar por cada persona de 65 o más",
  points: trend(censuses, (census) => census.profile.total.aged_15_64_per_aged_65_plus, one.format),
  note: `En ${censuses[0]!.year} eran ${one.format(censuses[0]!.profile.total.aged_15_64_per_aged_65_plus)}.`,
});

export const replacementGroups = (censuses: readonly Census[]): BarGroup[] => censuses.map(({ year, profile }) => ({
  label: String(year), bars: AREAS.map((area) => {
    const value = profile[area].aged_15_19_per_100_aged_60_64;
    return { value, text: integer.format(value), detail: `${integer.format(value)} jóvenes por cada 100` };
  }),
}));

export function replacementNote(censuses: readonly Census[]): string {
  const falls = AREAS.every((area) => always(censuses.map((census) => census.profile[area].aged_15_19_per_100_aged_60_64), (now, past) => now < past));
  return `Compara a los jóvenes que están por empezar a trabajar con quienes están por retirarse.${falls ? " El relevo se reduce en cada censo." : ""}`;
}

/** Los indicadores y las series de los gráficos, una fila por dato. Punto y coma, coma decimal y BOM: así Excel en español lo abre en columnas. */
export function populationCsv(censuses: readonly Census[], regions: Population["regions"] = [], municipalities: Population["municipalities"] = [], place = "Departamento"): string {
  const lines: (string | number)[][] = [["Tema", "Dato", "Área", "Grupo", "Año o período", "Valor", "Unidad"]];
  const add = (topic: string, name: string, area: string, group: string, period: string | number, value: number, unit: string) => { if (Number.isFinite(value)) lines.push([topic, name, area, group, period, value, unit]); };
  const names = ["Urbana", "Rural"];
  for (const census of censuses) {
    const { year, profile, areas } = census;
    add("Población", "Población total", place, "Total", year, census.population, "personas");
    AREAS.forEach((area, index) => {
      const name = names[index]!;
      add("Urbana y rural", "Población por área", name, "Total", year, areas[area].population, "personas");
      add("Urbana y rural", "Parte de la población", name, "Total", year, part(areas[area].population, census.population), "%");
    });
    add("Urbana y rural", "Habitantes urbanos por cada habitante rural", place, "Total", year, census.urban_per_rural, "habitantes");
    for (const [area, name] of [["total", place], ["urban", "Urbana"], ["rural", "Rural"]] as const) {
      const row = profile[area];
      add("Hombres y mujeres", "Población por sexo", name, "Mujeres", year, row.women, "personas");
      add("Hombres y mujeres", "Población por sexo", name, "Hombres", year, row.men, "personas");
      add("Hombres y mujeres", "Mujeres por cada 100 hombres", name, "Total", year, row.women_per_100_men, "mujeres");
      add("Edades", "Niñas y niños", name, "0 a 4 años", year, row.aged_0_4, "personas");
      add("Edades", "Personas mayores", name, "60 años o más", year, row.aged_60_plus, "personas");
      add("Edades", "Parte de la población de 60 años o más", name, "60 años o más", year, row.aged_60_plus_percentage, "%");
      add("Trabajo", "Personas de 15 a 64 años por cada persona de 65 o más", name, "Total", year, row.aged_15_64_per_aged_65_plus, "personas");
      add("Trabajo", "Jóvenes de 15 a 19 años por cada 100 personas de 60 a 64", name, "Total", year, row.aged_15_19_per_100_aged_60_64, "jóvenes");
    }
    for (const { group, population } of census.age_groups) add("Edades", "Grandes grupos de edad", place, bandLabel(group), year, population, "personas");
    add("Trabajo", "Parte de la población en edad de trabajar", place, "15 a 64 años", year, working(census), "%");
  }
  for (const { label, bars } of addedGroups(censuses)) bars.forEach((bar, index) => add("Urbana y rural", "Personas que se sumaron entre censos", names[index]!, "Total", label, bar.value, "personas"));
  for (const census of censuses) for (const row of pyramidRows(census).reverse()) for (const [group, value, percentage] of [["Mujeres", row.women, row.womenPart], ["Hombres", row.men, row.menPart]] as const) {
    add("Edades", "Pirámide de edades", place, `${group} de ${row.label} años`, census.year, value, "personas");
    add("Edades", "Pirámide de edades", place, `${group} de ${row.label} años`, census.year, percentage, "% de la población");
  }
  const addMatrix = (topic: string, area: string, rows: readonly MatrixRow[]) => {
    for (const { label, cells } of rows) for (const [index, { year, count, rate, share: percentage }] of cells.entries()) {
      add(topic, "Cantidad", area, label, year, count, "personas");
      if (rate !== undefined) add(topic, "Tasa media anual de crecimiento", area, label, `${cells[index - 1]!.year} a ${year}`, rate, "% anual");
      if (percentage !== undefined) add(topic, "Porcentaje de la población", area, label, year, percentage, "%");
    }
    for (const { label, cells } of variationRows(rows)) for (const { period, amount, part: percentage } of cells) {
      add(topic, "Variación de habitantes", area, label, period, amount, "personas");
      if (percentage !== undefined) add(topic, "Variación porcentual", area, label, period, percentage, "%");
    }
  };
  addMatrix("Crecimiento", place, areaMatrix(censuses));
  addMatrix("Hombres y mujeres", place, sexMatrix(censuses));
  for (const { name, matrix } of municipalRows(municipalities, censuses)) addMatrix("Urbanización y ruralidad municipal", name, matrix);
  const latest = censuses.at(-1)?.year ?? "";
  for (const { name, people, urban, rural } of regionRows(regions)) {
    add("Regiones", "Población por región", name, "Total", latest, people, "personas");
    if (urban !== undefined) add("Regiones", "Población por región", name, "Área urbana", latest, urban, "personas");
    if (rural !== undefined) add("Regiones", "Población por región", name, "Área rural", latest, rural, "personas");
  }
  const cell = (value: string | number): string => typeof value === "number" ? String(Math.round(value * 100) / 100).replace(".", ",") : /[";\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  return "\uFEFF" + lines.map((line) => line.map(cell).join(";")).join("\r\n") + "\r\n";
}
