/**
 * Única lista de temáticas de la página departamental, con el trazo de cada ícono en un lienzo de 24.
 * Para activar una: quitar `soon`, darle su dato y su panel en SitdDepartment.
 */
export const departmentTopics = [
  { id: "poblacion", label: "Población", icon: "M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m19 0v-2a4 4 0 0 0-4-4M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8 0a3.5 3.5 0 0 0 0-7" },
  { id: "proyectos", label: "Proyectos", icon: "M3 7h18v14H3zm5 0V3h8v4m-13 6h18m-11 0v3h4v-3" },
  { id: "migracion", label: "Migración", icon: "M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4", soon: true },
  { id: "educacion", label: "Educación", icon: "M2 9l10-5 10 5-10 5zM6 11.5V17c3 2.6 9 2.6 12 0v-5.5M22 9v6", soon: true },
  { id: "salud", label: "Salud", icon: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z", soon: true },
  { id: "servicios-basicos", label: "Servicios básicos", icon: "M12 2c-3 4-7 8-7 12a7 7 0 0 0 14 0c0-4-4-8-7-12Z", soon: true },
  { id: "caminos", label: "Caminos y transporte", icon: "M4 21 9 3M20 21 15 3M12 3v3m0 4v3m0 4v4", soon: true },
  { id: "medio-ambiente", label: "Medio ambiente", icon: "M4 19C1 9 10 4 21 3c-1 10-6 19-15 17m-2 1c3-5 6-8 11-11", soon: true },
  { id: "turismo", label: "Turismo y cultura", icon: "M3 10 12 3l9 7M3 21h18M6 10v8m6-8v8m6-8v8", soon: true },
  { id: "economia", label: "Economía", icon: "M3 3v18h18M7 16l5-5 4 2 5-6", soon: true },
] as const satisfies readonly { id: string; label: string; icon: string; soon?: true }[];

type AnyTopic = (typeof departmentTopics)[number];
/** Temáticas que ya se pueden abrir. */
export type DepartmentTopic = Exclude<AnyTopic, { soon: true }>;
export const activeTopics = departmentTopics.filter((item): item is DepartmentTopic => !("soon" in item));
export const soonTopics = departmentTopics.filter((item) => "soon" in item);

/** Valores de «?tema=» de versiones anteriores que hoy están dentro de Proyectos. */
const OLD_PROJECTS = ["inversion", "infraestructura", "desarrollo-social"];

/** Temática abierta por «?tema=»; sin valor, con uno desconocido o que aún no está activo, la página pide elegir. */
export function departmentTopicOf(tema: unknown): DepartmentTopic | undefined {
  const id = String(tema ?? "");
  const wanted = OLD_PROJECTS.includes(id) ? "proyectos" : id;
  return activeTopics.find((item) => item.id === wanted);
}
