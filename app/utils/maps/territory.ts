import type { MunicipalityOrigin, TerritoryLevel, TerritoryScope } from '~/types/territory'

export const territoryLevels = {
  regions: { label: 'Regiones', path: 'regiones', boundary: 'region-boundaries', id: 'region_id' },
  provinces: { label: 'Provincias', path: 'provincias', boundary: 'province-boundaries', id: 'province_id' },
  municipalities: { label: 'Municipios', path: 'municipios', boundary: 'municipality-boundaries', id: 'municipality_id' },
} as const

export const territoryLevelKeys: TerritoryLevel[] = ['regions', 'provinces', 'municipalities']

export function territoryLink(level: TerritoryLevel, id: number, origin?: MunicipalityOrigin) {
  const path = '/simred/' + territoryLevels[level].path + '/' + id
  if (level !== 'municipalities' || !origin) return path
  const group = origin.level === 'regions' ? 'region' : 'provincia'
  return path + '?' + group + '=' + origin.id
}

export function territoryScope(level: TerritoryLevel, id: number): TerritoryScope {
  return { [territoryLevels[level].id]: id }
}

export function territoryColor(color?: string | null): string {
  return color && /^#[\da-f]{6}$/i.test(color) ? color : '#8a7351'
}

export const municipalityMapSelection = { fill: '#1d9a87', stroke: '#0b595a' }
