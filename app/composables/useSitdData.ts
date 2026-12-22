import type { InvestmentDistributions, InvestmentMetrics } from "~/types/observatoryInvestment";
import { topicOfSector } from "~/data/simredTopics";
import { bob, type TrafficLight } from "~/utils/simredFormat";
import type { SimredFilter } from "~/composables/useSimredData";

/** Proyecto publicado, con los territorios que toca según la API pública. */
export interface SitdProject {
  id: number;
  name: string;
  institution: string;
  sector: string;
  topic?: string;
  status: string;
  statusCode: string;
  light?: TrafficLight;
  cost: number;
  regionIds: number[];
  provinceIds: number[];
  municipalityIds: number[];
  municipalityNames: string[];
}

export interface SitdStatus {
  code: string;
  name: string;
  light?: TrafficLight;
  count: number;
}

export interface SitdInstitution {
  code: string;
  name: string;
  count: number;
  cost: number;
}

/** Cartera de un territorio: cifras agregadas por Laravel y la lista de proyectos. */
export interface SitdScope {
  count: number;
  cost: number;
  statuses: SitdStatus[];
  institutions: SitdInstitution[];
  projects: SitdProject[];
}

interface ApiProject {
  id: number;
  name: string;
  short_name: string | null;
  total_cost_bob: string | null;
  institution: { code: string | null; name: string } | null;
  sector: { name: string } | null;
  project_status: { name: string; code: string | null; traffic_light: string | null } | null;
  provinces?: { id: number }[];
  municipalities?: { id: number; name: string; region_id: number | null; province_id: number | null }[];
}

const asLight = (value: string | null | undefined): TrafficLight | undefined =>
  value === "green" || value === "amber" || value === "red" ? value : undefined;

const unique = (values: (number | null | undefined)[]) => [...new Set(values.filter((value): value is number => typeof value === "number"))];

/** Consulta la cartera de un territorio: un filtro a la vez (ninguno es el departamento). */
export function useSitdScope(filter: ComputedRef<SimredFilter | undefined>, key: ComputedRef<string>) {
  const api = useSimredApi();

  return useAsyncData<SitdScope | null>(key, async (_app, { signal }) => {
    const query = filter.value;
    if (!query) return null;
    const [dashboard, distributions, rows] = await Promise.all([
      api.get<{ data: InvestmentMetrics }>("/public/investment/dashboard", query, signal),
      api.get<{ data: InvestmentDistributions }>("/public/investment/distributions", query, signal),
      api.pages<ApiProject>("/public/investment/projects", { ...query, sort_by: "total_cost_bob", sort_direction: "desc" }, signal),
    ]);
    return {
      count: dashboard.data.project_count,
      cost: bob(dashboard.data.total_cost.known_amount_bob),
      statuses: (distributions.data.project_statuses ?? []).map((row) => ({
        code: row.category.code ?? String(row.category.id),
        name: row.category.name,
        light: asLight(row.category.traffic_light),
        count: row.metrics.project_count,
      })),
      institutions: (distributions.data.institutions ?? []).map((row) => ({
        code: row.category.code ?? row.category.name,
        name: row.category.name,
        count: row.metrics.project_count,
        cost: bob(row.metrics.total_cost.known_amount_bob),
      })).sort((a, b) => b.cost - a.cost),
      projects: rows.map((row): SitdProject => ({
        id: row.id,
        name: row.short_name || row.name,
        institution: row.institution?.code ?? row.institution?.name ?? "",
        sector: row.sector?.name ?? "",
        topic: topicOfSector(row.sector?.name),
        status: row.project_status?.name ?? "Sin estado",
        statusCode: row.project_status?.code ?? "",
        light: asLight(row.project_status?.traffic_light),
        cost: bob(row.total_cost_bob),
        regionIds: unique((row.municipalities ?? []).map((item) => item.region_id)),
        provinceIds: unique([...(row.provinces ?? []).map((item) => item.id), ...(row.municipalities ?? []).map((item) => item.province_id)]),
        municipalityIds: unique((row.municipalities ?? []).map((item) => item.id)),
        municipalityNames: (row.municipalities ?? []).map((item) => item.name),
      })).sort((a, b) => b.cost - a.cost),
    };
  }, { deep: false, lazy: true, watch: [key] });
}
