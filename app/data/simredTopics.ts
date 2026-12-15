/**
 * Temáticas del dashboard territorial de SIMRED.
 *
 * Cada sector de la cartera de inversión pertenece a una sola temática. Los
 * sectores se reconocen por su nombre en la API pública (`sector.name`), porque
 * los identificadores pueden cambiar entre instalaciones.
 */

export type SimredTopicStatus = "completo" | "parcial" | "pendiente";

export interface SimredTopic {
  id: string;
  label: string;
  /** Texto corto para la portada y el índice. */
  description: string;
  status: SimredTopicStatus;
  /** Sectores de la cartera que forman la temática. */
  sectors: readonly string[];
  /** Qué se mostrará y de dónde vendrá cuando todavía no hay datos. */
  missing?: readonly { title: string; detail: string }[];
  icon: string;
}

export const simredTopics = [
  {
    id: "resumen",
    label: "Resumen",
    description: "Panorama del territorio y de todas sus temáticas",
    status: "completo",
    sectors: [],
    icon: "M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16",
  },
  {
    id: "poblacion",
    label: "Población",
    description: "Censo 2024 del INE, por incorporar",
    status: "pendiente",
    sectors: [],
    missing: [
      { title: "Población, hogares y viviendas.", detail: "Llegará con el Censo 2024 del INE, por municipio, y se sumará por provincia, región y departamento." },
      { title: "Edad, sexo y área urbana o rural.", detail: "Se mostrará cuando el INE publique las tablas municipales del Censo 2024." },
    ],
    icon: "M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m19 0v-2a4 4 0 0 0-4-4M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8 0a3.5 3.5 0 0 0 0-7",
  },
  {
    id: "desarrollo-social",
    label: "Desarrollo social",
    description: "Inversión en salud, educación y seguridad",
    status: "parcial",
    sectors: ["Salud", "Educación", "Seguridad ciudadana"],
    missing: [
      { title: "Establecimientos de salud y unidades educativas.", detail: "Se mostrarán cuando los ministerios de Salud y Educación publiquen sus registros por municipio. Hoy solo se muestra la inversión." },
    ],
    icon: "M3 7h18v14H3zm4 0V3h10v4m-8 7h6m-3-3v6",
  },
  {
    id: "servicios-basicos",
    label: "Servicios básicos",
    description: "Inversión en agua y energía",
    status: "parcial",
    sectors: ["Agua potable y pozos", "Energía eléctrica"],
    missing: [
      { title: "Cobertura de agua, saneamiento y electricidad por hogar.", detail: "Llegará con el Censo 2024 del INE. Hoy solo se muestra la inversión, no cuántas familias tienen el servicio." },
    ],
    icon: "M12 2c-3 4-7 8-7 12a7 7 0 0 0 14 0c0-4-4-8-7-12Z",
  },
  {
    id: "infraestructura",
    label: "Infraestructura",
    description: "Caminos, puentes y transporte",
    status: "parcial",
    sectors: ["Infraestructura vial", "Puentes", "Equipamiento urbano y transporte", "Equipamiento y maquinaria"],
    missing: [
      { title: "Red vial y estado de los caminos.", detail: "Se mostrará cuando la ABC y la Gobernación publiquen sus capas de la red vial. Hoy solo se muestra la inversión." },
    ],
    icon: "M3 21h18M7 21 10 3m7 18L14 3m-2 2v3m0 3v3m0 3v3",
  },
  {
    id: "medio-ambiente",
    label: "Medio ambiente",
    description: "Riego y obras hidráulicas",
    status: "parcial",
    sectors: ["Riego y obras hidráulicas"],
    missing: [
      { title: "Áreas protegidas, cuencas y riesgos.", detail: "Se mostrarán cuando se publiquen las capas del SERNAP y del Viceministerio de Defensa Civil. Hoy solo se muestra la inversión en riego." },
    ],
    icon: "M4 19C1 9 10 4 21 3c-1 10-6 19-15 17m-2 1c3-5 6-8 11-11",
  },
  {
    id: "economia",
    label: "Economía y producción",
    description: "Aún sin proyectos ni indicadores",
    status: "pendiente",
    sectors: ["Producción agropecuaria"],
    missing: [
      { title: "Proyectos de producción agropecuaria.", detail: "La cartera publicada todavía no tiene proyectos de este sector." },
      { title: "Producción, empleo y actividad económica.", detail: "Se mostrarán cuando el INE y el Ministerio de Desarrollo Rural publiquen datos por municipio." },
    ],
    icon: "M3 3v18h18M7 16l5-5 4 2 5-6",
  },
  {
    id: "turismo",
    label: "Turismo y cultura",
    description: "Un proyecto de turismo y patrimonio",
    status: "parcial",
    sectors: ["Turismo y patrimonio"],
    missing: [
      { title: "Atractivos y patrimonio registrados.", detail: "Se mostrarán cuando se publique el inventario turístico departamental. Hoy solo se muestra la inversión." },
    ],
    icon: "M3 10 12 3l9 7M3 21h18M6 10v8m6-8v8m6-8v8",
  },
  {
    id: "presupuesto",
    label: "Presupuesto municipal",
    description: "Documentos POA publicados",
    status: "parcial",
    sectors: [],
    missing: [
      { title: "Presupuesto y ejecución municipal en cifras.", detail: "Hoy solo están los documentos POA que publica cada gobierno municipal." },
    ],
    icon: "M6 3h10l3 3v15H6zM9 11h7m-7 4h7m-7 3h4",
  },
  {
    id: "proyectos",
    label: "Proyectos",
    description: "Cartera GADLP 2027 y ABC 2026",
    status: "completo",
    sectors: [],
    icon: "M3 7h18v14H3zm5 0V3h8v4m-13 6h18m-11 0v3h4v-3",
  },
] as const satisfies readonly SimredTopic[];

export type SimredTopicId = (typeof simredTopics)[number]["id"];

/** Temáticas que se calculan a partir de sectores de la cartera. */
export const sectorTopics: readonly SimredTopic[] = simredTopics.filter((topic) => topic.sectors.length > 0);

export const topicStatusColor: Record<SimredTopicStatus, string> = {
  completo: "#3F7D58",
  parcial: "#C9962E",
  pendiente: "#A9A9A2",
};

export const topicStatusLabel: Record<SimredTopicStatus, string> = {
  completo: "datos completos",
  parcial: "datos parciales",
  pendiente: "todavía sin datos",
};

export function findTopic(id: unknown): SimredTopic | undefined {
  return simredTopics.find((topic) => topic.id === id);
}

function normalize(name: string): string {
  return name.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLocaleLowerCase("es-BO");
}

const sectorIndex = new Map(sectorTopics.flatMap((topic) => topic.sectors.map((sector) => [normalize(sector), topic.id] as const)));

/** Temática a la que pertenece un sector, por su nombre. */
export function topicOfSector(name: string | null | undefined): string | undefined {
  return name ? sectorIndex.get(normalize(name)) : undefined;
}
