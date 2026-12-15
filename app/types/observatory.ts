export type MappedTerritoryLevel = "region" | "province" | "municipality";
export type TerritoryLevel = "department" | MappedTerritoryLevel;

export interface Territory {
  id: number;
  name: string;
  color: string | null;
  code?: string | null;
}

export interface Municipality extends Territory {
  official_code: string | null;
  region_id: number | null;
  province_id: number | null;
  region: Territory | null;
  province: Territory | null;
}

export interface TerritoryContext {
  level: TerritoryLevel;
  id: number | null;
  name: string;
}

export interface ObservatoryCatalog {
  regions: Territory[];
  provinces: Territory[];
  municipalities: Municipality[];
}
