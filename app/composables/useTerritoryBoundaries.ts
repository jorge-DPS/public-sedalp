import type { TerritoryBoundaries, TerritoryLevel } from '~/types/territory'
import { territoryLevels } from '~/utils/maps/territory'

export function useTerritoryBoundaries(level: TerritoryLevel) {
  const { public: { apiBase } } = useRuntimeConfig()

  return useAsyncData('territory-boundaries:' + level, async (_app, { signal }) => {
    const result = await $fetch<TerritoryBoundaries>('/public/' + territoryLevels[level].boundary, {
      baseURL: apiBase,
      headers: { Accept: 'application/geo+json' },
      signal,
      timeout: 30000,
      retry: 0,
    })

    if (result.type !== 'FeatureCollection' || !Array.isArray(result.features)) {
      throw new Error('GeoJSON no válido')
    }
    return result
  }, {
    server: false,
    lazy: true,
    deep: false,
    getCachedData: (key, nuxtApp, context) => context.cause === 'initial' ? nuxtApp.payload.data[key] : undefined,
  })
}
