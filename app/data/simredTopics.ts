export const observatoryTopics = [
  { id: "territorio", label: "Conoce tu territorio", availability: "publicado", description: "División territorial y delimitaciones publicadas.", icon: "M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16" },
  { id: "poblacion", label: "Población", availability: "demostracion", description: "Población, hogares, edad y evolución.", icon: "M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m19 0v-2a4 4 0 0 0-4-4M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8 0a3.5 3.5 0 0 0 0-7" },
  { id: "salud", label: "Salud", availability: "demostracion", description: "Atención primaria y acceso a servicios de salud.", icon: "M3 7h18v14H3zm4 0V3h10v4m-8 7h6m-3-3v6" },
  { id: "educacion", label: "Educación", availability: "demostracion", description: "Unidades educativas y disponibilidad territorial.", icon: "m2 9 10-5 10 5-10 5-10-5Zm4 2v6c4 3 8 3 12 0v-6m4-2v8" },
  { id: "economia", label: "Economía y producción", availability: "demostracion", description: "Producción, actividad económica y empleo.", icon: "M3 3v18h18M7 16l5-5 4 2 5-6" },
  { id: "desarrollo-social", label: "Desarrollo social", availability: "demostracion", description: "Educación, salud y protección social.", icon: "M3 7h18v14H3zm4 0V3h10v4m-8 7h6m-3-3v6" },
  { id: "servicios-basicos", label: "Agua y saneamiento", availability: "demostracion", description: "Agua, saneamiento y otros servicios de los hogares.", icon: "M12 2c-3 4-7 8-7 12a7 7 0 0 0 14 0c0-4-4-8-7-12Z" },
  { id: "infraestructura", label: "Infraestructura", availability: "parcial", description: "Capas publicadas y cartera de proyectos de infraestructura.", icon: "M3 21h18M7 21 10 3m7 18L14 3m-2 2v3m0 3v3m0 3v3" },
  { id: "medio-ambiente", label: "Medio ambiente", availability: "demostracion", description: "Agua, uso del suelo, biodiversidad y riesgos.", icon: "M4 19C1 9 10 4 21 3c-1 10-6 19-15 17m-2 1c3-5 6-8 11-11" },
  { id: "presupuesto", label: "Planificación", availability: "publicado", description: "POA, reformulaciones y documentos publicados por municipio.", icon: "M6 3h10l3 3v15H6zM9 11h7m-7 4h7m-7 3h4" },
  { id: "proyectos", label: "Proyectos e inversión pública", availability: "publicado", description: "Cartera pública, costos informados y presupuestos por gestión.", icon: "M3 7h18v14H3zm5 0V3h8v4m-13 6h18m-11 0v3h4v-3" },
  { id: "turismo", label: "Turismo y cultura", availability: "demostracion", description: "Patrimonio, atractivos y servicios turísticos.", icon: "M3 10 12 3l9 7M3 21h18M6 10v8m6-8v8m6-8v8" },
  { id: "gobierno", label: "Gobierno municipal", availability: "publicado", description: "Autoridades, gestiones y documentación municipal publicada.", icon: "m3 8 9-5 9 5H3Zm2 3v7m5-7v7m4-7v7m5-7v7M3 21h18" },
] as const;

export type ObservatoryTopic = (typeof observatoryTopics)[number]["id"];
export type IndicatorTopic = Exclude<ObservatoryTopic, "territorio" | "presupuesto" | "proyectos" | "gobierno">;

export const primaryObservatoryTopics = ["territorio", "poblacion", "salud", "educacion", "presupuesto", "proyectos"] as const;

export const observatoryTopicColors: Partial<Record<ObservatoryTopic, string>> = {
  poblacion: "#427B8C",
  salud: "#AD565D",
  educacion: "#5277A3",
  presupuesto: "#807096",
  proyectos: "#886F38",
  "medio-ambiente": "#587849",
  "servicios-basicos": "#407D84",
  economia: "#9C633D",
};

export function isIndicatorTopic(topic: ObservatoryTopic): topic is IndicatorTopic {
  return topic !== "territorio" && topic !== "presupuesto" && topic !== "proyectos" && topic !== "gobierno";
}
