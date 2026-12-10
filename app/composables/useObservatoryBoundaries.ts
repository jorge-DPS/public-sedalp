import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";

export type ObservatoryBoundaryLevel = "region" | "province" | "municipality";

type BoundaryProperties = {
  name: string;
  color?: string | null;
  region_id?: number;
  province_id?: number;
  municipality_id?: number;
  region_name?: string;
  province_name?: string;
};

export type ObservatoryBoundary = Feature<Polygon | MultiPolygon, BoundaryProperties>;
type BoundaryCache = Partial<Record<ObservatoryBoundaryLevel, ObservatoryBoundary[]>>;

export function observatoryBoundaryId(feature: ObservatoryBoundary, level: ObservatoryBoundaryLevel): number | undefined {
  return feature.properties[level === "region" ? "region_id" : level === "province" ? "province_id" : "municipality_id"];
}

export function useObservatoryBoundaryCache() {
  return useState<BoundaryCache>("simred:observatory-boundaries", () => shallowRef({}));
}

export function useObservatoryBoundaries(levels: Ref<ObservatoryBoundaryLevel[]>) {
  const { public: { apiBase } } = useRuntimeConfig();
  const boundaries = useObservatoryBoundaryCache();
  const pending = reactive(new Set<ObservatoryBoundaryLevel>());
  const failures = reactive(new Set<ObservatoryBoundaryLevel>());
  const requests = new Map<ObservatoryBoundaryLevel, AbortController>();
  const loading = computed(() => levels.value.some((level) => pending.has(level) || (!boundaries.value[level] && !failures.has(level))));
  const failed = computed(() => levels.value.some((level) => failures.has(level)));

  async function load(level: ObservatoryBoundaryLevel): Promise<void> {
    if (boundaries.value[level] || requests.has(level)) return;
    const request = new AbortController();
    requests.set(level, request);
    pending.add(level);
    failures.delete(level);
    try {
      const result = await $fetch<FeatureCollection<Polygon | MultiPolygon, BoundaryProperties>>(
        "/public/" + level + "-boundaries",
        { baseURL: apiBase, signal: request.signal, retry: 0, timeout: 30000, headers: { Accept: "application/geo+json" } },
      );
      if (request.signal.aborted) return;
      if (result?.type !== "FeatureCollection" || !Array.isArray(result.features)) {
        throw new Error("Respuesta cartográfica inválida");
      }
      const features = result.features.filter((feature) =>
        (feature?.geometry?.type === "Polygon" || feature?.geometry?.type === "MultiPolygon")
        && Array.isArray(feature.geometry.coordinates)
        && feature.geometry.coordinates.length > 0
        && typeof feature.properties?.name === "string"
        && Number.isInteger(observatoryBoundaryId(feature, level)),
      );
      boundaries.value = { ...boundaries.value, [level]: features };
    } catch {
      if (!request.signal.aborted) failures.add(level);
    } finally {
      if (requests.get(level) === request) {
        requests.delete(level);
        pending.delete(level);
      }
    }
  }

  function retry(): void {
    for (const level of levels.value) void load(level);
  }

  watch(levels, (required) => {
    for (const [level, request] of requests) {
      if (required.includes(level)) continue;
      request.abort();
      requests.delete(level);
      pending.delete(level);
    }
    retry();
  }, { immediate: true });

  onScopeDispose(() => {
    for (const request of requests.values()) request.abort();
  });

  return { boundaries, loading, failed, retry };
}
