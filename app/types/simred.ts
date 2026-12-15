import type { RouteLocationRaw } from "vue-router";
import type { SimredContextInput, SimredLevel } from "~/composables/useSimredData";
import type { Municipality, Territory } from "~/types/observatory";

export interface SimredPlace {
  id: number;
  /** Nombre corto: «Altiplano Norte», «Omasuyos», «Achacachi». */
  name: string;
  color: string;
}

/** Contexto territorial de una pantalla, derivado de la URL y del catálogo. */
export interface SimredContext extends SimredContextInput {
  /** Nombre corto del territorio. */
  name: string;
  /** Nombre con su tipo: «Región Altiplano Norte», «Provincia Omasuyos». */
  title: string;
  region?: SimredPlace;
  province?: SimredPlace;
  municipality?: SimredPlace;
  /** Color de identidad de la región (o gris en el departamento). */
  color: string;
  members: Municipality[];
  /** Provincias con municipios dentro de la región. */
  provinces: SimredPlace[];
}

export interface SimredCatalog {
  regions: Territory[];
  provinces: Territory[];
  municipalities: Municipality[];
}

export type SimredLink = (level: SimredLevel, id?: number | null, topic?: string) => RouteLocationRaw;

export const levelLabel: Record<SimredLevel, string> = {
  department: "Departamento",
  region: "Región",
  province: "Provincia",
  municipality: "Municipio",
};

export const levelNoun: Record<SimredLevel, string> = {
  department: "del departamento",
  region: "de la región",
  province: "de la provincia",
  municipality: "del municipio",
};

export const levelIn: Record<SimredLevel, string> = {
  department: "en el departamento",
  region: "en la región",
  province: "en la provincia",
  municipality: "en el municipio",
};
