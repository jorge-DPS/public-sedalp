/**
 * Censos de una región, provincia o municipio con la misma forma que los del departamento en la API.
 * Total, urbana y rural salen de `/public/population`; sexo y edades, de `/public/population/municipalities`.
 */
import type { Population } from "~/composables/usePopulation";

type Census = Population["censuses"][number];
interface Ages { men: number[]; women: number[] }
/** Un municipio en la API: habitantes por censo, área y sexo en 20 grupos de cinco años. */
export interface MunicipalAges { id: number; official_code: string | null; censuses: { year: number; urban: Ages; rural: Ages }[] }

const GROUPS = Array.from({ length: 20 }, (_, index) => index === 19 ? "95+" : `${index * 5}-${index * 5 + 4}`);
const add = (lists: readonly (readonly number[])[]): number[] => GROUPS.map((_group, index) => lists.reduce((sum, list) => sum + (list[index] ?? 0), 0));
const sum = (list: readonly number[], from = 0, to = 100): number => list.slice(from / 5, to / 5).reduce((total, value) => total + value, 0);
/** Con dos decimales, como la API. Entre cero no hay resultado: NaN, que la descarga omite. */
const ratio = (part: number, total: number): number => total ? Math.round(part / total * 100) / 100 : NaN;
const percentage = (part: number, total: number): number => ratio(part * 100, total);

/** Edades de varios municipios sumadas: por censo, hombres y mujeres urbanos, y hombres y mujeres rurales. Si falta uno, la suma sería falsa: se avisa. */
export function sumAges(ages: readonly MunicipalAges[], ids: readonly number[]): number[][][] {
  const own = ages.filter((item) => ids.includes(item.id));
  if (own.length !== ids.length) throw new Error("La API no publica sexo y edades de todos los municipios del territorio.");
  return (own[0]?.censuses ?? []).map((_census, index) => (["urban", "rural"] as const).flatMap((area) =>
    (["men", "women"] as const).map((sex) => add(own.map((item) => item.censuses[index]![area][sex])))));
}

export function territoryCensuses(department: readonly Census[], municipalities: Population["municipalities"] = [], ages: readonly number[][][]): Census[] {
  let before: Census | undefined;
  return department.map(({ year, reference_date, source }, index) => {
    const [urbanMen = [], urbanWomen = [], ruralMen = [], ruralWomen = []] = ages[index] ?? [];
    const total = (read: "population" | "urban" | "rural") => municipalities.reduce((all, item) => all + (item.censuses.find((census) => census.year === year)?.[read] ?? 0), 0);
    const [population, urban, rural] = [total("population"), total("urban"), total("rural")];
    const profile = (men: number[], women: number[], people: number, previous?: number) => {
      const all = add([men, women]);
      return {
        population: people, added_since_previous_census: previous === undefined ? null : people - previous, men: sum(men), women: sum(women),
        women_percentage: percentage(sum(women), people), women_per_100_men: percentage(sum(women), sum(men)), aged_0_4: sum(all, 0, 5),
        aged_60_plus: sum(all, 60), aged_60_plus_percentage: percentage(sum(all, 60), people),
        aged_15_64_per_aged_65_plus: ratio(sum(all, 15, 65), sum(all, 65)), aged_15_19_per_100_aged_60_64: percentage(sum(all, 15, 20), sum(all, 60, 65)),
      };
    };
    const men = add([urbanMen, ruralMen]);
    const women = add([urbanWomen, ruralWomen]);
    const everyone = add([men, women]);
    const share = (people: number) => ({ population: people, percentage: percentage(people, population) });
    const census: Census = {
      year, reference_date, source, population,
      growth: before ? { absolute: population - before.population, percentage: percentage(population - before.population, before.population) } : null,
      areas: { urban: share(urban), rural: share(rural) },
      age_groups: [{ group: "0-14", ...share(sum(everyone, 0, 15)) }, { group: "15-64", ...share(sum(everyone, 15, 65)) }, { group: "65+", ...share(sum(everyone, 65)) }],
      urban_per_rural: ratio(urban, rural),
      profile: { total: profile(men, women, population, before?.population), urban: profile(urbanMen, urbanWomen, urban, before?.areas.urban.population), rural: profile(ruralMen, ruralWomen, rural, before?.areas.rural.population) },
      age_pyramid: GROUPS.map((group, position) => ({ group, men: share(men[position]!), women: share(women[position]!) })),
    };
    before = census;
    return census;
  });
}
