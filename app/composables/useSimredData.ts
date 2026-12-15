import type { InvestmentDistributions, InvestmentMetrics, InvestmentTerritoryRow } from "~/types/observatoryInvestment";
import { topicOfSector } from "~/data/simredTopics";
import { bob, type TrafficLight } from "~/utils/simredFormat";

/** Filtro territorial de la API pública: uno a la vez. */
export type SimredFilter = { region_id?: number; province_id?: number; municipality_id?: number };

export interface SimredAggregate {
  count: number;
  cost: number;
  /** En ejecución o concluidos (luz verde). */
  advancing: number;
  /** Paralizados o retrasados (luz roja). */
  stalled: number;
  stalledCost: number;
}

export interface SimredSector {
  id: number;
  name: string;
  topic?: string;
  count: number;
  cost: number;
}

export interface SimredInstitution {
  code: string;
  name: string;
  count: number;
  cost: number;
}

export interface SimredTerritoryValue {
  id: number;
  name: string;
  count: number;
  cost: number;
}

export interface SimredProject {
  id: number;
  name: string;
  institution: string;
  sector: string;
  status: string;
  light?: TrafficLight;
  cost: number;
  municipalities: { id: number; name: string }[];
}

export interface SimredScopeData {
  aggregate: SimredAggregate;
  sectors: SimredSector[];
  institutions: SimredInstitution[];
}

interface ApiPage<T> {
  data: T[];
  meta: { last_page: number };
}

interface ApiProject {
  id: number;
  name: string;
  short_name: string | null;
  total_cost_bob: string | null;
  institution: { code: string | null; name: string } | null;
  sector: { name: string } | null;
  project_status: { name: string; traffic_light: string | null } | null;
  municipalities: { id: number; name: string }[];
}

const TIMEOUT = 20000;

export function useSimredApi() {
  const { public: { apiBase } } = useRuntimeConfig();

  function get<T>(path: string, query: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
    return $fetch<T>(path, {
      baseURL: apiBase, query, signal, timeout: TIMEOUT, retry: 1, headers: { Accept: "application/json" },
    });
  }

  async function pages<T>(path: string, query: Record<string, unknown>, signal?: AbortSignal): Promise<T[]> {
    const rows: T[] = [];
    let page = 1;
    let last = 1;
    do {
      const result = await get<ApiPage<T>>(path, { ...query, per_page: 50, page }, signal);
      rows.push(...result.data);
      last = result.meta?.last_page ?? 1;
    } while (++page <= last);
    return rows;
  }

  async function scope(filter: SimredFilter, signal?: AbortSignal, sectorId?: number): Promise<SimredScopeData> {
    const query = { ...filter, ...(sectorId ? { sector_id: sectorId } : {}) };
    const [dashboard, distributions] = await Promise.all([
      get<{ data: InvestmentMetrics }>("/public/investment/dashboard", query, signal),
      get<{ data: InvestmentDistributions }>("/public/investment/distributions", query, signal),
    ]);
    const statuses = distributions.data.project_statuses ?? [];
    const byLight = (light: string) => statuses
      .filter((row) => row.category.traffic_light === light)
      .reduce((sum, row) => sum + row.metrics.project_count, 0);
    const stalledCost = statuses
      .filter((row) => row.category.traffic_light === "red")
      .reduce((sum, row) => sum + bob(row.metrics.total_cost.known_amount_bob), 0);
    return {
      aggregate: {
        count: dashboard.data.project_count,
        cost: bob(dashboard.data.total_cost.known_amount_bob),
        advancing: byLight("green"),
        stalled: byLight("red"),
        stalledCost,
      },
      sectors: (distributions.data.sectors ?? []).filter((row) => row.category.id !== null).map((row) => ({
        id: row.category.id as number,
        name: row.category.name,
        topic: topicOfSector(row.category.name),
        count: row.metrics.project_count,
        cost: bob(row.metrics.total_cost.known_amount_bob),
      })),
      institutions: (distributions.data.institutions ?? []).map((row) => ({
        code: row.category.code ?? row.category.name,
        name: row.category.name,
        count: row.metrics.project_count,
        cost: bob(row.metrics.total_cost.known_amount_bob),
      })),
    };
  }

  async function territories(level: "regions" | "provinces" | "municipalities", filter: SimredFilter, signal?: AbortSignal, sectorId?: number): Promise<SimredTerritoryValue[]> {
    const rows = await pages<InvestmentTerritoryRow>("/public/investment/territories/" + level,
      { ...filter, ...(sectorId ? { sector_id: sectorId } : {}) }, signal);
    return rows.map((row) => ({
      id: row.territory.id,
      name: row.territory.name ?? "",
      count: row.metrics.project_count,
      cost: bob(row.metrics.total_cost.known_amount_bob),
    }));
  }

  async function projects(filter: SimredFilter, signal?: AbortSignal, sectorId?: number): Promise<SimredProject[]> {
    const rows = await pages<ApiProject>("/public/investment/projects",
      { ...filter, ...(sectorId ? { sector_id: sectorId } : {}), sort_by: "total_cost_bob", sort_direction: "desc" }, signal);
    return rows.map((row): SimredProject => {
      const light = row.project_status?.traffic_light;
      return {
        id: row.id,
        name: row.short_name || row.name,
        institution: row.institution?.code ?? row.institution?.name ?? "",
        sector: row.sector?.name ?? "",
        status: row.project_status?.name ?? "Sin estado",
        light: light === "green" || light === "amber" || light === "red" ? light : undefined,
        cost: bob(row.total_cost_bob),
        municipalities: row.municipalities ?? [],
      };
    }).sort((a, b) => b.cost - a.cost);
  }

  return { get, pages, scope, territories, projects };
}

/** Suma datos de varios sectores (cada proyecto tiene un solo sector). */
export function mergeScopes(parts: readonly SimredScopeData[]): SimredScopeData {
  return {
    aggregate: parts.reduce<SimredAggregate>((sum, part) => ({
      count: sum.count + part.aggregate.count,
      cost: sum.cost + part.aggregate.cost,
      advancing: sum.advancing + part.aggregate.advancing,
      stalled: sum.stalled + part.aggregate.stalled,
      stalledCost: sum.stalledCost + part.aggregate.stalledCost,
    }), { count: 0, cost: 0, advancing: 0, stalled: 0, stalledCost: 0 }),
    sectors: parts.flatMap((part) => part.sectors),
    institutions: [],
  };
}

export function mergeTerritories(parts: readonly SimredTerritoryValue[][]): SimredTerritoryValue[] {
  const rows = new Map<number, SimredTerritoryValue>();
  for (const row of parts.flat()) {
    const current = rows.get(row.id);
    rows.set(row.id, current ? { ...current, count: current.count + row.count, cost: current.cost + row.cost } : { ...row });
  }
  return [...rows.values()];
}

/** Catálogo de sectores publicados con su identificador, para filtrar por temática. */
export function useSimredSectors() {
  const api = useSimredApi();
  return useAsyncData("simred-sectores", async (_app, { signal }) => (await api.scope({}, signal)).sectors, { deep: false, lazy: true });
}

export type SimredLevel = "department" | "region" | "province" | "municipality";

export interface SimredContextInput {
  level: SimredLevel;
  id: number | null;
  filter: SimredFilter;
  /** Municipios que pertenecen al territorio según el catálogo. */
  memberIds: readonly number[];
  /** Región de referencia (padre) para provincia y municipio. */
  regionId?: number;
  /** Municipios de la región de referencia, para comparar un municipio con sus vecinos. */
  regionMemberIds?: readonly number[];
}

export interface SimredLights {
  advancing: number;
  stalled: number;
  total: number;
}

export interface SimredPanelData {
  base: SimredScopeData;
  /** Solo la temática activa (suma de sus sectores). */
  topic?: SimredScopeData;
  /** Territorios hijos con la cartera (de la temática si hay una activa). */
  children: SimredTerritoryValue[];
  /** Avance por región (departamento, Resumen). */
  childLights?: Record<number, SimredLights>;
  projects?: SimredProject[];
  /** Región de referencia: cartera total o de la temática. */
  parent?: { cost: number; count: number };
  /** Sectores de la temática que existen en la cartera publicada. */
  topicSectors: SimredSector[];
}

const EMPTY_SCOPE: SimredScopeData = { aggregate: { count: 0, cost: 0, advancing: 0, stalled: 0, stalledCost: 0 }, sectors: [], institutions: [] };

export function useSimredPanelData(context: ComputedRef<SimredContextInput | undefined>, topicId: ComputedRef<string>, topicSectorNames: ComputedRef<readonly string[]>) {
  const api = useSimredApi();
  const sectorCatalog = useState<SimredSector[] | null>("simred:sector-catalog", () => null);

  async function catalogOfSectors(signal: AbortSignal): Promise<SimredSector[]> {
    if (!sectorCatalog.value) sectorCatalog.value = (await api.scope({}, signal)).sectors;
    return sectorCatalog.value;
  }

  async function lights(filter: SimredFilter, signal: AbortSignal): Promise<SimredLights> {
    const result = await api.get<{ data: InvestmentDistributions }>("/public/investment/distributions", filter, signal);
    const rows = result.data.project_statuses ?? [];
    const sum = (light?: string) => rows.filter((row) => !light || row.category.traffic_light === light)
      .reduce((total, row) => total + row.metrics.project_count, 0);
    return { advancing: sum("green"), stalled: sum("red"), total: sum() };
  }

  const key = computed(() => {
    const value = context.value;
    return value ? ["simred-panel", value.level, value.id ?? "lp", topicId.value].join(":") : "simred-panel:none";
  });

  return useAsyncData<SimredPanelData | null>(key, async (_app, { signal }) => {
    const ctx = context.value;
    if (!ctx) return null;
    const topic = topicId.value;
    const members = new Set(ctx.memberIds);
    const childLevel = ctx.level === "department" ? "regions" : "municipalities";
    const childFilter: SimredFilter = ctx.level === "municipality" && ctx.regionId ? { region_id: ctx.regionId } : ctx.filter;
    const childMembers = ctx.level === "municipality" ? new Set(ctx.regionMemberIds ?? []) : members;
    const keepChild = (row: SimredTerritoryValue) => ctx.level === "department" || childMembers.has(row.id);

    const sectors = topicSectorNames.value.length ? await catalogOfSectors(signal) : [];
    const wanted = new Set(topicSectorNames.value.map((name) => name.toLocaleLowerCase("es-BO")));
    const topicSectors = sectors.filter((sector) => wanted.has(sector.name.toLocaleLowerCase("es-BO")));
    const sectorIds = topicSectors.map((sector) => sector.id);
    const isSectorTopic = topicSectorNames.value.length > 0;
    const withProjects = ctx.level !== "department" || topic === "proyectos";

    const base = await api.scope(ctx.filter, signal);

    if (isSectorTopic) {
      const [parts, childParts, projectParts, parentParts] = await Promise.all([
        Promise.all(sectorIds.map((id) => api.scope(ctx.filter, signal, id))),
        Promise.all(sectorIds.map((id) => api.territories(childLevel, childFilter, signal, id))),
        withProjects ? Promise.all(sectorIds.map((id) => api.projects(ctx.filter, signal, id))) : Promise.resolve([]),
        ctx.regionId ? Promise.all(sectorIds.map((id) => api.scope({ region_id: ctx.regionId }, signal, id))) : Promise.resolve([]),
      ]);
      const parentScope = ctx.regionId ? mergeScopes(parentParts) : undefined;
      return {
        base,
        topic: sectorIds.length ? mergeScopes(parts) : EMPTY_SCOPE,
        children: mergeTerritories(childParts).filter(keepChild),
        projects: withProjects ? projectParts.flat().sort((a, b) => b.cost - a.cost) : undefined,
        parent: parentScope ? { cost: parentScope.aggregate.cost, count: parentScope.aggregate.count } : undefined,
        topicSectors,
      };
    }

    const [children, projects, childLights, parent] = await Promise.all([
      api.territories(childLevel, childFilter, signal).then((rows) => rows.filter(keepChild)),
      withProjects ? api.projects(ctx.filter, signal) : Promise.resolve(undefined),
      ctx.level === "department" && topic === "resumen"
        ? api.pages<{ id: number }>("/public/regions", {}, signal).then(async (regions) => Object.fromEntries(
          await Promise.all(regions.map(async (region) => [region.id, await lights({ region_id: region.id }, signal)] as const))))
        : Promise.resolve(undefined),
      ctx.regionId ? api.scope({ region_id: ctx.regionId }, signal) : Promise.resolve(undefined),
    ]);
    return {
      base,
      children,
      projects,
      childLights,
      parent: parent ? { cost: parent.aggregate.cost, count: parent.aggregate.count } : undefined,
      topicSectors,
    };
  }, { deep: false, lazy: true, watch: [key] });
}
