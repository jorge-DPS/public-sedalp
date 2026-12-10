export type DemonstrationTopic =
  | "poblacion"
  | "salud"
  | "educacion"
  | "economia"
  | "desarrollo-social"
  | "servicios-basicos"
  | "infraestructura"
  | "medio-ambiente"
  | "turismo";

type ThematicTopic = Exclude<DemonstrationTopic, "poblacion">;

interface DemonstrationIndicator {
  label: string;
  unit: string;
  value: (municipality: DemonstrationMunicipality) => number;
  denominator?: (municipality: DemonstrationMunicipality) => number;
}

export const sampleYears = [2001, 2012, 2018, 2024] as const;
export const sampleYear = sampleYears[3];
export const ageBands = ["0 a 14", "15 a 29", "30 a 44", "45 a 59", "60 a 74", "75 y más"] as const;

const examples = [
  { population: 28400, ages: [27, 23, 21, 16, 9, 4], female: 51, urban: 64, occupancy: 3.72, growth: 6 },
  { population: 18650, ages: [32, 23, 20, 14, 8, 3], female: 49, urban: 43, occupancy: 4.11, growth: 8 },
  { population: 11720, ages: [24, 20, 22, 17, 11, 6], female: 52, urban: 37, occupancy: 3.54, growth: 3 },
  { population: 38940, ages: [29, 23, 21, 15, 8, 4], female: 51, urban: 71, occupancy: 3.85, growth: 10 },
  { population: 4520, ages: [23, 17, 21, 18, 13, 8], female: 49, urban: 32, occupancy: 3.39, growth: 2 },
  { population: 6900, ages: [35, 23, 20, 13, 6, 3], female: 50, urban: 26, occupancy: 4.32, growth: 11 },
] as const;

function proportion(total: number, percentage: number): number {
  return Math.round((total * percentage) / 100);
}

interface DemonstrationPopulation {
  population: number;
  men: number;
  women: number;
  urban: number;
  rural: number;
  under15: number;
  households: number;
  dwellings: number;
  ages: Array<{ label: typeof ageBands[number]; men: number; women: number }>;
  history: Array<{ year: typeof sampleYears[number]; population: number }>;
  arrived: number;
  departed: number;
}

export interface DemonstrationMunicipality extends DemonstrationPopulation {
  id: number;
  employment: { active: number; occupied: number };
  example: number;
}

export interface DemonstrationPopulationSummary extends DemonstrationPopulation {
  under15Share: number;
}

export function demonstrationMunicipality(id: number): DemonstrationMunicipality {
  const sample = (id - 1) % examples.length;
  const profile = examples[sample] ?? examples[0];
  const population = profile.population + 265 * Math.floor((id - 1) / examples.length);
  let assigned = 0;
  let cumulativeShare = 0;
  const ages = ageBands.map((label, index) => {
    cumulativeShare += profile.ages[index] ?? 0;
    const cumulativePopulation = proportion(population, cumulativeShare);
    const agePopulation = cumulativePopulation - assigned;
    assigned = cumulativePopulation;
    const women = proportion(agePopulation, profile.female + index - 2);
    return { label, men: agePopulation - women, women };
  });
  const history = sampleYears.map((year) => ({
    year,
    population: proportion(population, 100 - Math.round((sampleYear - year) * (profile.growth + 6) / 10)),
  }));
  const under15 = ages[0]!.men + ages[0]!.women;
  const women = sumDemonstration(ages, (entry) => entry.women);
  const urban = proportion(population, profile.urban);
  const active = proportion(population - under15, 59 + sample * 2);
  const households = Math.round(population / profile.occupancy);

  return {
    id, population, ages, history, example: sample,
    men: population - women,
    women,
    urban,
    rural: population - urban,
    under15,
    households,
    dwellings: Math.ceil(households / (0.88 + sample * 0.014)),
    arrived: proportion(population, 2.1 + sample * 0.23),
    departed: proportion(population, 2.3 + sample * 0.12),
    employment: { active, occupied: proportion(active, 89 + sample) },
  };
}

export function summarizeDemonstrationPopulation(municipalityIds: readonly number[]): DemonstrationPopulationSummary | null {
  const entries = [...new Set(municipalityIds.filter((id) => Number.isSafeInteger(id) && id > 0))].map(demonstrationMunicipality);
  if (!entries.length) return null;
  const total = (field: "population" | "men" | "women" | "urban" | "rural" | "under15" | "households" | "dwellings" | "arrived" | "departed") =>
    sumDemonstration(entries, (entry) => entry[field]);
  const population = total("population");
  const under15 = total("under15");

  return {
    population,
    men: total("men"),
    women: total("women"),
    urban: total("urban"),
    rural: total("rural"),
    under15,
    under15Share: 100 * under15 / population,
    households: total("households"),
    dwellings: total("dwellings"),
    arrived: total("arrived"),
    departed: total("departed"),
    ages: ageBands.map((label, index) => ({
      label,
      men: sumDemonstration(entries, (entry) => entry.ages[index]!.men),
      women: sumDemonstration(entries, (entry) => entry.ages[index]!.women),
    })),
    history: sampleYears.map((year, index) => ({
      year,
      population: sumDemonstration(entries, (entry) => entry.history[index]!.population),
    })),
  };
}

const households = (entry: DemonstrationMunicipality): number => entry.households;
const population = (entry: DemonstrationMunicipality): number => entry.population;

function service(label: string, baseCoverage: number): DemonstrationIndicator {
  return {
    label,
    unit: "% de hogares",
    value: (entry) => proportion(entry.households, baseCoverage - 3 * entry.example),
    denominator: households,
  };
}

function count(label: string, unit: string, perThousand: number): DemonstrationIndicator {
  return {
    label,
    unit,
    value: (entry) => Math.round(entry.population * (perThousand + entry.example / 10) / 1000),
  };
}

const primaryCare = {
  label: "Población que acudió a atención primaria",
  unit: "% de la población",
  value: (entry: DemonstrationMunicipality) => proportion(entry.population, 65 + entry.example * 2),
  denominator: population,
};
const educationUnits = count("Unidades educativas", "establecimientos", 2);
const waterService = service("Agua por red", 88);
const roadNetwork = count("Red vial registrada", "km", 7);
const riskPrevention = count("Acciones de prevención de riesgos", "acciones", 0.6);
const recordedVisits = count("Visitas registradas", "visitas", 324);

function perResidents(indicator: DemonstrationIndicator, entries: readonly DemonstrationMunicipality[], base: number): number {
  return base * sumDemonstration(entries, indicator.value) / sumDemonstration(entries, population);
}

export const thematicIndicators: Record<ThematicTopic, {
  description: string;
  indicators: DemonstrationIndicator[];
  interpret: (entries: readonly DemonstrationMunicipality[], format: (value: number) => string) => string;
}> = {
  salud: {
    description: "Consulta cuántas personas acudieron a atención primaria durante el periodo ilustrativo.",
    indicators: [
      primaryCare,
      { label: "Personas que acudieron a atención primaria", unit: "personas", value: primaryCare.value },
    ],
    interpret: (entries, format) =>
      "Por cada 100 habitantes, aproximadamente " + format(Math.round(perResidents(primaryCare, entries, 100))) + " acudieron a atención primaria.",
  },
  educacion: {
    description: "Consulta la cantidad de establecimientos educativos del escenario.",
    indicators: [educationUnits],
    interpret: (entries, format) =>
      "Hay " + format(perResidents(educationUnits, entries, 10000)) + " unidades educativas por cada 10.000 habitantes en este escenario.",
  },
  economia: {
    description: "Actividad económica, empleo y unidades productivas.",
    indicators: [
      { label: "Personas económicamente activas", unit: "personas", value: (entry) => entry.employment.active },
      {
        label: "Tasa de ocupación",
        unit: "% de la población económicamente activa",
        value: (entry) => entry.employment.occupied,
        denominator: (entry) => entry.employment.active,
      },
      count("Unidades productivas agropecuarias", "unidades", 23),
      count("Establecimientos de comercio", "establecimientos", 12),
      count("Establecimientos industriales", "establecimientos", 1.8),
      count("Iniciativas de encadenamiento productivo", "iniciativas", 0.2),
    ],
    interpret: (entries, format) => {
      const active = sumDemonstration(entries, (entry) => entry.employment.active);
      const occupied = sumDemonstration(entries, (entry) => entry.employment.occupied);
      return "De cada 100 personas económicamente activas, alrededor de " + format(Math.round(100 * occupied / active)) + " tienen una ocupación.";
    },
  },
  "desarrollo-social": {
    description: "Educación, salud, protección social y participación cultural.",
    indicators: [
      educationUnits,
      primaryCare,
      count("Personas inscritas en programas de protección social", "personas", 91),
      count("Espacios para deporte", "espacios", 0.8),
      count("Encuentros de cultura e identidad", "encuentros", 0.6),
    ],
    interpret: (entries, format) =>
      "En este escenario, cerca de " + format(Math.round(perResidents(primaryCare, entries, 100))) + " de cada 100 habitantes acudieron a atención primaria.",
  },
  "servicios-basicos": {
    description: "Consulta la cobertura de agua por red, saneamiento y otros servicios en los hogares.",
    indicators: [
      waterService,
      service("Saneamiento", 77),
      service("Energía eléctrica", 98),
      service("Recolección de residuos", 79),
      service("Gas domiciliario", 62),
      service("Internet en el hogar", 68),
    ],
    interpret: (entries, format) => {
      const homesWithoutWaterService = sumDemonstration(entries, households) - sumDemonstration(entries, waterService.value);
      return "El escenario registra " + format(homesWithoutWaterService) + " hogares sin conexión de agua por red.";
    },
  },
  infraestructura: {
    description: "Red vial, conectividad y equipamiento de un escenario ilustrativo.",
    indicators: [
      roadNetwork,
      count("Rutas de transporte", "rutas", 0.3),
      count("Equipamientos públicos", "equipamientos", 1.2),
      count("Instalaciones de apoyo productivo", "instalaciones", 0.4),
      count("Puntos de acceso público a internet", "puntos", 0.3),
    ],
    interpret: (entries, format) =>
      "La red vial del escenario equivale a " + format(perResidents(roadNetwork, entries, 1000)) + " km por cada 1.000 habitantes.",
  },
  "medio-ambiente": {
    description: "Seguimiento de recursos naturales y acciones de gestión ambiental.",
    indicators: [
      count("Puntos de monitoreo hídrico", "puntos", 0.4),
      count("Intervenciones de restauración de suelos", "intervenciones", 0.35),
      count("Iniciativas de conservación de biodiversidad", "iniciativas", 0.35),
      riskPrevention,
      count("Acciones de adaptación climática", "acciones", 0.4),
      count("Puntos de monitoreo de calidad ambiental", "puntos", 0.25),
    ],
    interpret: (entries, format) =>
      "Se registran " + format(perResidents(riskPrevention, entries, 10000)) + " acciones de prevención por cada 10.000 habitantes en el escenario.",
  },
  turismo: {
    description: "Oferta, visitas y programación turística y cultural.",
    indicators: [
      count("Atractivos inventariados", "atractivos", 0.7),
      count("Bienes patrimoniales registrados", "bienes", 0.5),
      count("Prestadores de servicios turísticos", "prestadores", 1.4),
      recordedVisits,
      count("Actividades del calendario cultural", "actividades", 0.9),
      count("Circuitos turísticos", "circuitos", 0.2),
    ],
    interpret: (entries, format) =>
      "Por cada 100 residentes hubo " + format(perResidents(recordedVisits, entries, 100)) + " visitas registradas durante el periodo ilustrativo.",
  },
};

export function sumDemonstration<T>(entries: readonly T[], value: (entry: T) => number): number {
  return entries.reduce((total, entry) => total + value(entry), 0);
}

export function calculateDemonstrationIndicator(indicator: DemonstrationIndicator, entries: DemonstrationMunicipality[]): number | null {
  if (!entries.length) return null;
  const numerator = sumDemonstration(entries, indicator.value);
  if (!indicator.denominator) return numerator;
  const denominator = sumDemonstration(entries, indicator.denominator);
  return denominator > 0 ? 100 * numerator / denominator : null;
}
