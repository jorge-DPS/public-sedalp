import type { Municipality, ObservatoryCatalog, Territory } from "~/types/observatory";

export function useObservatoryCatalog() {
  const { public: { apiBase } } = useRuntimeConfig();

  async function getCatalog<T>(path: keyof ObservatoryCatalog, signal: AbortSignal): Promise<T[]> {
    const items: T[] = [];
    let page = 1;
    let lastPage: number;

    do {
      const result = await $fetch<{ data: T[]; meta: { last_page: number } }>(
        `/public/${path}`, {
          baseURL: apiBase,
          query: { per_page: 50, page },
          headers: { Accept: "application/json" },
          signal,
          timeout: 15000,
          retry: 0,
        },
      );
      items.push(...result.data);
      lastPage = result.meta.last_page;
    } while (++page <= lastPage);

    return items;
  }

  return useAsyncData("simred-catalog", async (_app, { signal }) => {
    const [regions, provinces, municipalities] = await Promise.all([
      getCatalog<Territory>("regions", signal),
      getCatalog<Territory>("provinces", signal),
      getCatalog<Municipality>("municipalities", signal),
    ]);
    return { regions, provinces, municipalities };
  }, { deep: false, lazy: true });
}
