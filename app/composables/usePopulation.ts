export interface PopulationArea { population: number; percentage: number | null }

/** Indicadores de todo el departamento o de una de sus áreas. */
export interface PopulationProfile {
  added_since_previous_census: number | null;
  men: number;
  women: number;
  women_per_100_men: number;
  aged_0_4: number;
  aged_60_plus: number;
  aged_60_plus_percentage: number;
  aged_15_64_per_aged_65_plus: number;
  aged_15_19_per_100_aged_60_64: number;
}

/** Población publicada por la API: censos de menor a mayor año y regiones del último censo. */
export interface Population {
  censuses: {
    year: number;
    reference_date: string;
    source: string;
    population: number;
    growth: { absolute: number; percentage: number | null } | null;
    areas: { urban: PopulationArea; rural: PopulationArea };
    age_groups: { group: string; population: number }[];
    urban_per_rural: number;
    profile: Record<"total" | "urban" | "rural", PopulationProfile>;
    age_pyramid: { group: string; men: PopulationArea; women: PopulationArea }[];
  }[];
  /** `areas` puede faltar en un backend anterior: se muestra «—». */
  regions: { id: number; name: string; population: number; growth: { absolute: number; percentage: number | null } | null; areas?: { urban: PopulationArea; rural: PopulationArea } }[];
  /** Un backend anterior no la publica: sin ella, la sección municipal no se muestra. */
  municipalities?: { id: number; name: string; region_id: number | null; censuses: { year: number; population: number; urban: number; rural: number }[] }[];
}

export function usePopulation() {
  const api = useSimredApi();
  return useAsyncData<Population>("sitd:poblacion", async (_app, { signal }) => {
    const { data } = await api.get<{ data: Population }>("/public/population", {}, signal);
    // Un backend sin sexo ni grupos de edad no alcanza para la página: se avisa en lugar de romperla.
    if (data.censuses.some((census) => !census.profile || !census.age_pyramid)) throw new Error("La API de población no incluye sexo ni grupos de edad.");
    return data;
  }, { deep: false, lazy: true });
}
