/** Cálculos del SITD sobre la lista de obras publicada. */
import type { SitdProject } from "~/composables/useSitdData";
import { advanceLight, type TrafficLight } from "~/utils/simredFormat";

/** Semáforo del SITD: los únicos colores de estado. Gris = sin datos o sin obras. */
export const lightColor: Record<TrafficLight, string> = { green: "#3F7D58", amber: "#C9A23A", red: "#B4473D" };
export const grayColor = "#B9BCBF";
/** Fondo suave de cada color, para las celdas de la matriz. */
export const lightSoft: Record<TrafficLight, string> = { green: "#DCEBE1", amber: "#F4EBCD", red: "#F3DCD9" };

export const colorOf = (light: TrafficLight | undefined): string => light ? lightColor[light] : grayColor;

/** Estado de una obra en palabras simples. */
const statusWords: Record<string, string> = {
  en_ejecucion: "En marcha",
  concluido_cierre: "Terminada",
  en_contratacion: "En contratación",
  gestion_financiamiento: "Por empezar",
  sin_inicio_cartera: "Sin fecha de inicio",
  paralizado_retrasado: "Paralizada",
};
export const statusWord = (project: SitdProject): string => statusWords[project.statusCode] ?? project.status;

/**
 * Temas del SITD. «Proyectos e inversión» es toda la cartera; los demás
 * reúnen sectores por su nombre en la API.
 */
export interface SitdTopic {
  id: string;
  label: string;
  /** Para titulares: «En agua y energía se invierten…». */
  phrase: string;
  /** Qué son sus obras: «obras de agua potable y energía eléctrica». */
  works: string;
  sectors: readonly string[];
  /** Su indicador principal todavía no tiene datos: la pestaña queda en gris. */
  pending?: boolean;
  /** Qué llegará con el Censo 2024 para este tema. */
  census?: string;
}
export const DEFAULT_TOPIC = "inversion";
export const sitdTopics: readonly SitdTopic[] = [
  { id: DEFAULT_TOPIC, label: "Proyectos e inversión", phrase: "", works: "", sectors: [] },
  { id: "poblacion", label: "Población", phrase: "población", works: "", sectors: [], pending: true },
  { id: "educacion", label: "Educación", phrase: "educación", works: "educación", sectors: ["Educación"], pending: true },
  { id: "salud", label: "Salud", phrase: "salud", works: "salud", sectors: ["Salud"], pending: true },
  {
    id: "servicios-basicos", label: "Servicios básicos", phrase: "agua y energía", works: "agua potable y energía eléctrica",
    sectors: ["Agua potable y pozos", "Energía eléctrica"], census: "cuántas familias tienen agua o luz",
  },
  { id: "medio-ambiente", label: "Medio ambiente", phrase: "riego y obras hidráulicas", works: "riego y obras hidráulicas", sectors: ["Riego y obras hidráulicas"] },
  { id: "economia", label: "Economía", phrase: "producción", works: "producción agropecuaria", sectors: ["Producción agropecuaria"] },
  { id: "turismo", label: "Turismo y cultura", phrase: "turismo y patrimonio", works: "turismo y patrimonio", sectors: ["Turismo y patrimonio"] },
];

/** Tema abierto por «?tema=»; lo desconocido o pendiente (también el antiguo «resumen») es toda la cartera. */
export const topicIdOf = (tema: unknown): string => sitdTopics.find((item) => item.id === tema && !item.pending)?.id ?? DEFAULT_TOPIC;

const normalize = (name: string) => name.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLocaleLowerCase("es-BO");
const sectorIs = (project: SitdProject, names: readonly string[]) => names.some((name) => normalize(name) === normalize(project.sector));

export const projectsOf = (projects: readonly SitdProject[], topic: SitdTopic): SitdProject[] =>
  topic.id === DEFAULT_TOPIC ? [...projects] : projects.filter((project) => sectorIs(project, topic.sectors));

export const bySectors = (projects: readonly SitdProject[], names: readonly string[]): SitdProject[] =>
  projects.filter((project) => sectorIs(project, names));

/** Sectores de caminos y de agua. */
export const ROADS = ["Infraestructura vial", "Puentes"];
export const WATER = ["Agua potable y pozos"];

export interface Advance {
  total: number;
  advancing: number;
  stalled: number;
  stalledCost: number;
  /** Obras que todavía no empiezan (por contratar o sin inicio). */
  waiting: number;
  cost: number;
  light?: TrafficLight;
}

export function advanceOf(projects: readonly SitdProject[]): Advance {
  const advancing = projects.filter((project) => project.light === "green").length;
  const stalled = projects.filter((project) => project.light === "red");
  return {
    total: projects.length,
    advancing,
    stalled: stalled.length,
    stalledCost: stalled.reduce((sum, project) => sum + project.cost, 0),
    waiting: projects.filter((project) => project.light === "amber").length,
    cost: projects.reduce((sum, project) => sum + project.cost, 0),
    light: advanceLight(advancing, projects.length),
  };
}

export type TerritoryKey = "regionIds" | "provinceIds" | "municipalityIds";

/** Avance y monto por territorio. Una obra que toca varios cuenta completa en cada uno. */
export function advanceBy(projects: readonly SitdProject[], key: TerritoryKey, ids: readonly number[]): Map<number, Advance> {
  return new Map(ids.map((id) => [id, advanceOf(projects.filter((project) => project[key].includes(id)))]));
}

export const costOf = (projects: readonly SitdProject[]) => projects.reduce((sum, project) => sum + project.cost, 0);

/** Lista en castellano: «a, b y c». */
export function listOf(names: readonly string[], last = "y"): string {
  return names.length < 2 ? (names[0] ?? "") : names.slice(0, -1).join(", ") + ` ${last} ` + names[names.length - 1];
}

const NUMBER_WORDS = ["Ninguno", "Un", "Dos", "Tres", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve", "Diez"];
/** «Tres» para números chicos, cifra para los demás. */
export const numberWord = (value: number): string => NUMBER_WORDS[value] ?? String(value);

/** Artículo para nombrar una región en una frase: «el Altiplano Norte», «los Yungas», «la región Amazónica». */
export function regionPhrase(name: string): string {
  if (/^Altiplano/i.test(name)) return "el " + name;
  if (/^(Valles|Yungas)/i.test(name)) return "los " + name;
  return "la región " + name;
}

export const institutionPhrase = (code: string): string => code === "GADLP" ? "la Gobernación" : code === "ABC" ? "la ABC" : code;
