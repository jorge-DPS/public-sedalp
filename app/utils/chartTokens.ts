/** Colores de theme.css que usan los gráficos (SitdApex los lee del navegador). */
export type ChartTokens = Record<"navy" | "copper" | "steel" | "slate" | "sand" | "body" | "white", string>;
export interface ChartTooltip { title: string; lines: string[] }

/** Una serie: su nombre, la clase de la leyenda y el mismo color dentro del gráfico. */
export interface ChartSeries { label: string; tone: string; token: keyof ChartTokens }
export const AREA_SERIES: ChartSeries[] = [{ label: "Área urbana", tone: "bg-brand-navy", token: "navy" }, { label: "Área rural", tone: "bg-brand-copper", token: "copper" }];
/** El total va primero y más claro; urbana y rural conservan su color. */
export const GROWTH_SERIES: ChartSeries[] = [{ label: "Total", tone: "bg-simred-slate", token: "slate" }, { label: "Urbana", tone: "bg-brand-navy", token: "navy" }, { label: "Rural", tone: "bg-brand-copper", token: "copper" }];
export const SEX_SERIES: ChartSeries[] = [{ label: "Hombres", tone: "bg-simred-slate", token: "slate" }, { label: "Mujeres", tone: "bg-simred-sand", token: "sand" }];
/** Del censo más antiguo, más claro, al último, más oscuro. */
const CENSUS_TONES = [{ tone: "bg-simred-slate", token: "slate" }, { tone: "bg-simred-steel", token: "steel" }, { tone: "bg-brand-navy", token: "navy" }] as const;
/** Hasta tres censos: uno por tono. */
export const censusSeries = (years: readonly number[]): ChartSeries[] => years.map((year, index) => ({ label: `Censo ${year}`, ...CENSUS_TONES.slice(-years.length)[index]! }));
