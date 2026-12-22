/** Cálculos del SITD sobre la lista de proyectos publicada. */
import type { SitdProject, SitdStatus } from "~/composables/useSitdData";
import { sectorTopics } from "~/data/simredTopics";
import { advanceLight, type TrafficLight } from "~/utils/simredFormat";

export const lightColor: Record<TrafficLight, string> = { green: "#3F7D58", amber: "#C9962E", red: "#B5473A" };
export const META = 2 / 3;

/** Orden y color de cada estado en la barra apilada. */
const statusStyle: Record<string, { order: number; color: string }> = {
  en_ejecucion: { order: 0, color: "#3F7D58" },
  concluido_cierre: { order: 1, color: "#8DB89B" },
  en_contratacion: { order: 2, color: "#C9962E" },
  gestion_financiamiento: { order: 3, color: "#E6CB8C" },
  sin_inicio_cartera: { order: 4, color: "#D3CFC2" },
  paralizado_retrasado: { order: 5, color: "#B5473A" },
};

export interface SitdStatusRow extends SitdStatus {
  color: string;
}

export function statusRows(statuses: readonly SitdStatus[]): SitdStatusRow[] {
  return statuses
    .filter((row) => row.count > 0)
    .map((row) => ({ ...row, color: statusStyle[row.code]?.color ?? (row.light ? lightColor[row.light] : "#A9A9A2") }))
    .sort((a, b) => (statusStyle[a.code]?.order ?? 9) - (statusStyle[b.code]?.order ?? 9));
}

/** Estados contados a partir de la lista de proyectos (para un subconjunto). */
export function statusesOf(projects: readonly SitdProject[]): SitdStatus[] {
  const rows = new Map<string, SitdStatus>();
  for (const project of projects) {
    const row = rows.get(project.statusCode) ?? { code: project.statusCode, name: project.status, light: project.light, count: 0 };
    row.count += 1;
    rows.set(project.statusCode, row);
  }
  return [...rows.values()];
}

export interface Advance {
  total: number;
  advancing: number;
  stalled: number;
  cost: number;
  light?: TrafficLight;
}

export function advanceOf(projects: readonly SitdProject[]): Advance {
  const advancing = projects.filter((project) => project.light === "green").length;
  return {
    total: projects.length,
    advancing,
    stalled: projects.filter((project) => project.light === "red").length,
    cost: projects.reduce((sum, project) => sum + project.cost, 0),
    light: advanceLight(advancing, projects.length),
  };
}

export interface TopicAdvance extends Advance {
  id: string;
  label: string;
  icon: string;
  sectors: { name: string; light?: TrafficLight; total: number }[];
}

/** Avance por temática; sus sectores llevan su propio semáforo. */
export function topicAdvance(projects: readonly SitdProject[]): TopicAdvance[] {
  return sectorTopics.map((topic) => {
    const own = projects.filter((project) => project.topic === topic.id);
    const sectors = topic.sectors.map((name) => {
      const list = own.filter((project) => project.sector.localeCompare(name, "es-BO", { sensitivity: "base" }) === 0);
      const advancing = list.filter((project) => project.light === "green").length;
      return { name, total: list.length, light: advanceLight(advancing, list.length) };
    }).filter((sector) => sector.total > 0);
    return { id: topic.id, label: topic.label, icon: topic.icon, ...advanceOf(own), sectors };
  }).filter((row) => row.total > 0);
}

export type TerritoryKey = "regionIds" | "provinceIds" | "municipalityIds";

/** Avance y monto por territorio. Un proyecto que toca varios cuenta completo en cada uno. */
export function advanceBy(projects: readonly SitdProject[], key: TerritoryKey, ids: readonly number[]): Map<number, Advance> {
  return new Map(ids.map((id) => [id, advanceOf(projects.filter((project) => project[key].includes(id)))]));
}

export function share(part: number, total: number): number {
  return total > 0 ? part / total : 0;
}

/** Oscurece un color de región hacia el azul institucional para usarlo con texto blanco. */
export function deepen(hex: string, amount = 0.38): string {
  const parse = (value: string) => [1, 3, 5].map((index) => Number.parseInt(value.slice(index, index + 2), 16));
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return "#1D2532";
  const [r, g, b] = parse(hex);
  const [nr, ng, nb] = parse("#1D2532");
  const mix = (a = 0, z = 0) => Math.round(a * (1 - amount) + z * amount).toString(16).padStart(2, "0");
  return "#" + mix(r, nr) + mix(g, ng) + mix(b, nb);
}
