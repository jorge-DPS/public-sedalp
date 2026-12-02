import type { LaravelPaginatedResponse } from '~/types/api'
import type { Municipality, Territory, TerritoryLevel, TerritoryScope } from '~/types/territory'

interface CachedCatalog {
  loadedAt: number
  items: unknown[]
}

const catalogLifetime = 60_000

export function usePublicCatalog<T>(path: string, scope: TerritoryScope = {}, remember = false) {
  const { public: { apiBase } } = useRuntimeConfig()
  const key = 'public-catalog:' + path + ':' + JSON.stringify(scope)
  const catalogCache = remember ? useState<Record<string, CachedCatalog>>('public-territory-catalog-cache', () => ({})) : undefined

  return useAsyncData(key, async (_app, { signal }) => {
    const items: T[] = []
    let page = 1
    let lastPage: number
    do {
      const result = await $fetch<LaravelPaginatedResponse<T>>(path, {
        baseURL: apiBase,
        query: { ...scope, page, per_page: 50 },
        headers: { Accept: 'application/json' },
        signal,
        timeout: 15000,
        retry: 0,
      })
      items.push(...result.data)
      lastPage = result.meta.last_page
      page++
    } while (page <= lastPage)

    if (catalogCache && !signal.aborted) {
      catalogCache.value[key] = { loadedAt: Date.now(), items }
    }
    return items
  }, {
    lazy: true,
    deep: false,
    getCachedData: remember ? (cacheKey, app, context) => {
      if (app.isHydrating) return app.payload.data[cacheKey] as T[] | undefined
      const cached = catalogCache?.value[cacheKey]
      if (context.cause === 'initial' && cached && Date.now() - cached.loadedAt < catalogLifetime) return cached.items as T[]
      return undefined
    } : undefined,
  })
}

export function useTerritoryCatalog<T extends Territory = Territory>(level: TerritoryLevel, scope: TerritoryScope = {}) {
  return usePublicCatalog<T>('/public/' + level, scope, true)
}

export function useMunicipalityCatalog(scope: TerritoryScope = {}) {
  return useTerritoryCatalog<Municipality>('municipalities', scope)
}
