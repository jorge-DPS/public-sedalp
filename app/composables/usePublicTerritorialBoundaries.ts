import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";

type TerritoryLevel = "region" | "municipality";
type TerritoryProperties = {
  name: string;
  color: string | null;
  region_id: number;
  municipality_id?: number;
  region_name?: string;
};

export type TerritoryFeature = Feature<Polygon | MultiPolygon, TerritoryProperties>;
type TerritoryCollection = FeatureCollection<Polygon | MultiPolygon, TerritoryProperties>;

export function territoryColor(color: string | null): string {
  return typeof color === "string" && /^#[\da-f]{6}$/i.test(color) ? color : "#777c83";
}

export function usePublicTerritorialBoundaries() {
  const { public: { apiBase } } = useRuntimeConfig();
  const regions = shallowRef<TerritoryFeature[]>([]);
  const municipalities = shallowRef<TerritoryFeature[]>([]);
  const totals = ref<Record<TerritoryLevel, number | null>>({ region: null, municipality: null });
  const failed = ref(false);
  const loading = ref(true);
  let request: AbortController | undefined;

  async function getBoundaries(level: TerritoryLevel, signal: AbortSignal): Promise<TerritoryFeature[]> {
    const collection = await $fetch<TerritoryCollection>(`/public/${level}-boundaries`, {
      baseURL: apiBase, signal, timeout: 30000, retry: 0,
      headers: { Accept: "application/geo+json" },
    });
    if (collection?.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
      throw new Error("Respuesta cartográfica inválida");
    }
    return collection.features.filter(({ geometry, properties }) => {
      const id = level === "region" ? properties?.region_id : properties?.municipality_id;
      return (geometry?.type === "Polygon" || geometry?.type === "MultiPolygon")
        && Array.isArray(geometry.coordinates) && geometry.coordinates.length > 0
        && Number.isInteger(id) && typeof properties?.name === "string";
    });
  }

  async function getTotal(catalog: "regions" | "municipalities", signal: AbortSignal): Promise<number | null> {
    const result = await $fetch<{ meta?: { total: number } }>(`/public/${catalog}`, {
      baseURL: apiBase, signal, timeout: 10000, retry: 0, query: { per_page: 1 },
      headers: { Accept: "application/json" },
    });
    return result.meta?.total ?? null;
  }

  async function load(): Promise<void> {
    if (request) return;
    request = new AbortController();
    const { signal } = request;
    loading.value = true;
    failed.value = false;

    const [regional, municipal, regionTotal, municipalityTotal] = await Promise.allSettled([
      getBoundaries("region", signal),
      getBoundaries("municipality", signal),
      getTotal("regions", signal),
      getTotal("municipalities", signal),
    ]);
    if (signal.aborted) return;

    failed.value = regional.status === "rejected" || municipal.status === "rejected";
    if (regional.status === "fulfilled") regions.value = regional.value;
    if (municipal.status === "fulfilled") municipalities.value = municipal.value;
    if (regionTotal.status === "fulfilled") totals.value.region = regionTotal.value;
    if (municipalityTotal.status === "fulfilled") totals.value.municipality = municipalityTotal.value;

    loading.value = false;
    request = undefined;
  }

  onMounted(load);
  onBeforeUnmount(() => request?.abort());

  return { regions, municipalities, totals, failed, loading, load };
}
