/** Regiones, provincias y municipios con sus datos resumen y sus parientes, desde el catálogo. */
import type { Population } from "~/composables/usePopulation";
import { REGIONS } from "../data/regions.ts";
import { municipalName } from "./populationStats.ts";
import { count, regionShortName, titleCase } from "./simredFormat.ts";

export type TerritoryKind = "region" | "province" | "municipality";
interface LevelText { slug: string; title: string; back: string; lead: string; of: string; kind: string }
export const LEVELS: Readonly<Record<TerritoryKind, LevelText>> = {
  region: { slug: "regiones", title: "Las siete regiones de La Paz", back: "Volver a las regiones", lead: "Señale una región en el mapa o en la lista.", of: "de la región", kind: "Región" },
  province: { slug: "provincias", title: "Las 20 provincias de La Paz", back: "Volver a las provincias", lead: "Señale una provincia en el mapa o en la lista.", of: "de la provincia", kind: "Provincia" },
  municipality: { slug: "municipios", title: "Los 87 municipios de La Paz", back: "Volver a los municipios", lead: "Búsquelo por su nombre o en su provincia.", of: "del municipio de", kind: "Municipio de" },
};
export const levelOf = (slug: unknown): TerritoryKind | undefined => (Object.keys(LEVELS) as TerritoryKind[]).find((level) => LEVELS[level].slug === slug);

export interface Place { id: number; name: string }
export interface TerritoryFacts extends Place {
  /** «de la región Amazónica», para títulos. */
  of: string;
  /** Superficie aproximada; sin dato si el municipio no está en el archivo. */
  km2?: number;
  /** Parte del departamento (0 a 1), entre la suma de las superficies de todos los municipios. */
  share?: number;
  /** Animal de la región. */
  icon?: string;
  /** Sin dato mientras la API de población no responda. */
  people?: number;
  /** Códigos oficiales de sus municipios. */
  codes: string[];
  /** Los suyos en una región o provincia; en un municipio, los de su provincia o, si está solo en ella, los de su región. */
  municipalities: Place[];
  /** Solo en municipios. */
  region?: Place;
  province?: Place;
  /** Es el único municipio de su provincia. */
  alone?: boolean;
}

interface Catalog {
  regions: readonly Place[];
  provinces: readonly Place[];
  municipalities: readonly (Place & { official_code: string | null; region_id: number | null; province_id: number | null })[];
}

const byName = (a: Place, b: Place) => a.name.localeCompare(b.name, "es-BO");

/** Los territorios de un nivel: regiones de norte a sur; provincias y municipios por nombre. */
export function territoryFacts(level: TerritoryKind, catalog: Catalog, population: Population["municipalities"], surface: Readonly<Record<string, number>>): TerritoryFacts[] {
  const people = new Map(population?.map((item) => [item.id, item.censuses.at(-1)?.population ?? 0]));
  const places = (items: Catalog["municipalities"]): Place[] => items.map(({ id, name }) => ({ id, name: municipalName(name) })).sort(byName);
  const whole = Object.values(surface).reduce((sum, value) => sum + value, 0);
  const facts = (id: number, name: string, own: Catalog["municipalities"], mates = own): TerritoryFacts => {
    const codes = own.flatMap((item) => item.official_code ?? []);
    const known = codes.length === own.length && codes.every((code) => code in surface);
    const km2 = known && own.length ? codes.reduce((sum, code) => sum + surface[code]!, 0) : undefined;
    return {
      id, name, km2, share: km2 && km2 / whole, of: `${LEVELS[level].of} ${name}`, codes, municipalities: places(mates),
      people: own.length && own.every((item) => people.has(item.id)) ? own.reduce((sum, item) => sum + people.get(item.id)!, 0) : undefined,
    };
  };
  const { regions, provinces, municipalities } = catalog;
  if (level === "region") {
    const order = Object.keys(REGIONS);
    const place = (name: string) => order.includes(name) ? order.indexOf(name) : order.length;
    return regions.map((item) => {
      const own = facts(item.id, regionShortName(item.name), municipalities.filter((row) => row.region_id === item.id));
      return { ...own, ...REGIONS[own.name] };
    }).sort((a, b) => place(a.name) - place(b.name));
  }
  if (level === "province") return provinces.map((item) => facts(item.id, titleCase(item.name), municipalities.filter((row) => row.province_id === item.id))).sort(byName);
  return municipalities.map((item) => {
    const [region, province] = [regions.find((row) => row.id === item.region_id), provinces.find((row) => row.id === item.province_id)];
    const near = municipalities.filter((row) => province && row.province_id === province.id);
    return {
      ...facts(item.id, municipalName(item.name), [item], near.length > 1 ? near : municipalities.filter((row) => region ? row.region_id === region.id : row === item)),
      region: region && { id: region.id, name: regionShortName(region.name) },
      province: province && { id: province.id, name: titleCase(province.name) },
      alone: near.length === 1,
    };
  }).sort(byName);
}

/** «Ocupa el 7 % del departamento.» */
export function territoryShare(share: number): string {
  const percent = Math.round(share * 100);
  return `Ocupa ${share < 0.01 ? "menos del 1\u00a0%" : percent === 50 ? "la mitad" : `el ${percent}\u00a0%`} del departamento.`;
}

/** Los tres datos resumen, ya escritos. */
export const territorySummary = ({ km2, people, municipalities, province }: TerritoryFacts): { label: string; value: string }[] => [
  { label: "Superficie", value: km2 === undefined ? "Sin dato" : `${count(km2)}\u00a0km²` },
  { label: "Población", value: people === undefined ? "Sin dato" : count(people) },
  province ? { label: "Provincia", value: province.name } : { label: "Municipios", value: count(municipalities.length) },
];
