export type DemonstrationTopic =
  | "poblacion"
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
export const ageBands = ["0 a 14", "15 a 24", "25 a 44", "45 a 64", "65 y más"] as const;

const examples = [
  { population: 28400, ages: [27, 17, 27, 20, 9], female: 51, occupancy: 3.72, growth: 6 },
  { population: 18650, ages: [32, 17, 25, 18, 8], female: 49, occupancy: 4.11, growth: 8 },
  { population: 11720, ages: [24, 16, 26, 22, 12], female: 52, occupancy: 3.54, growth: 3 },
  { population: 38940, ages: [29, 18, 28, 17, 8], female: 51, occupancy: 3.85, growth: 10 },
  { population: 4520, ages: [23, 14, 24, 24, 15], female: 49, occupancy: 3.39, growth: 2 },
  { population: 6900, ages: [35, 17, 27, 15, 6], female: 50, occupancy: 4.32, growth: 11 },
] as const;

function proportion(total: number, percentage: number): number {
  return Math.round((total * percentage) / 100);
}

export interface DemonstrationMunicipality {
  id: number;
  population: number;
  households: number;
  dwellings: number;
  ages: Array<{ label: typeof ageBands[number]; men: number; women: number }>;
  history: Array<{ year: typeof sampleYears[number]; population: number }>;
  arrived: number;
  departed: number;
  employment: { active: number; occupied: number };
  example: number;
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
  const first = ages[0]!;
  const active = proportion(population - first.men - first.women, 59 + sample * 2);
  const households = Math.round(population / profile.occupancy);

  return {
    id, population, ages, history, example: sample,
    households,
    dwellings: Math.ceil(households / (0.88 + sample * 0.014)),
    arrived: proportion(population, 2.1 + sample * 0.23),
    departed: proportion(population, 2.3 + sample * 0.12),
    employment: { active, occupied: proportion(active, 89 + sample) },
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

export const thematicIndicators: Record<ThematicTopic, {
  description: string;
  indicators: DemonstrationIndicator[];
}> = {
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
  },
  "desarrollo-social": {
    description: "Educación, salud, protección social y participación cultural.",
    indicators: [
      count("Unidades educativas", "establecimientos", 2),
      {
        label: "Población que acudió a atención primaria",
        unit: "% de la población",
        value: (entry) => proportion(entry.population, 65 + entry.example * 2),
        denominator: population,
      },
      count("Personas inscritas en programas de protección social", "personas", 91),
      count("Espacios para deporte", "espacios", 0.8),
      count("Encuentros de cultura e identidad", "encuentros", 0.6),
    ],
  },
  "servicios-basicos": {
    description: "Cobertura de servicios en los hogares.",
    indicators: [
      service("Agua por red", 88),
      service("Saneamiento", 77),
      service("Energía eléctrica", 98),
      service("Recolección de residuos", 79),
      service("Gas domiciliario", 62),
      service("Internet en el hogar", 68),
    ],
  },
  infraestructura: {
    description: "Red vial, conectividad y equipamiento de un escenario ilustrativo.",
    indicators: [
      count("Red vial registrada", "km", 7),
      count("Rutas de transporte", "rutas", 0.3),
      count("Equipamientos públicos", "equipamientos", 1.2),
      count("Instalaciones de apoyo productivo", "instalaciones", 0.4),
      count("Puntos de acceso público a internet", "puntos", 0.3),
    ],
  },
  "medio-ambiente": {
    description: "Seguimiento de recursos naturales y acciones de gestión ambiental.",
    indicators: [
      count("Puntos de monitoreo hídrico", "puntos", 0.4),
      count("Intervenciones de restauración de suelos", "intervenciones", 0.35),
      count("Iniciativas de conservación de biodiversidad", "iniciativas", 0.35),
      count("Acciones de prevención de riesgos", "acciones", 0.6),
      count("Acciones de adaptación climática", "acciones", 0.4),
      count("Puntos de monitoreo de calidad ambiental", "puntos", 0.25),
    ],
  },
  turismo: {
    description: "Oferta, visitas y programación turística y cultural.",
    indicators: [
      count("Atractivos inventariados", "atractivos", 0.7),
      count("Bienes patrimoniales registrados", "bienes", 0.5),
      count("Prestadores de servicios turísticos", "prestadores", 1.4),
      count("Visitas registradas", "visitas", 324),
      count("Actividades del calendario cultural", "actividades", 0.9),
      count("Circuitos turísticos", "circuitos", 0.2),
    ],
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
