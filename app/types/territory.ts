import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson'

export type TerritoryLevel = 'regions' | 'provinces' | 'municipalities'
export type TerritoryGroup = Exclude<TerritoryLevel, 'municipalities'>

export interface Territory {
  id: number
  name: string
  color: string | null
  code?: string | null
}

export interface Municipality extends Territory {
  official_code: string
  province_id: number
  region_id: number | null
  province: Territory | null
  region: Territory | null
}

export interface MunicipalityOrigin {
  level: TerritoryGroup
  id: number
}


export interface TerritoryScope {
  region_id?: number
  province_id?: number
  municipality_id?: number
}

export interface BoundaryProperties {
  name: string
  color: string | null
  layer_id?: number
  region_id?: number | null
  province_id?: number
  municipality_id?: number
  region_name?: string | null
  province_name?: string | null
}

export type TerritoryFeature = Feature<Polygon | MultiPolygon, BoundaryProperties>
export type TerritoryBoundaries = FeatureCollection<Polygon | MultiPolygon, BoundaryProperties>

export interface TerritoryMapFeature {
  territoryId: number
  level: TerritoryLevel
  feature: TerritoryFeature
  outline?: boolean
}
