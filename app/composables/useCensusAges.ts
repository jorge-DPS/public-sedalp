import { sumAges, type CensusAges } from "~/utils/territoryCensus";

/**
 * Habitantes por sexo y edad de un conjunto de municipios (códigos oficiales), por censo.
 * Es el único lugar que sabe de dónde salen: cuando la API los publique por territorio, se cambia solo aquí.
 * El archivo se descarga al abrir un territorio; la página recibe del servidor nada más que la suma.
 */
export function useCensusAges(codes: () => readonly string[]) {
  return useAsyncData(() => `sitd:edades:${codes().join("-")}`, async () => {
    const wanted = codes();
    if (!wanted.length) return null;
    const { default: ages } = await import("~/data/censusAges.json");
    return sumAges(ages as CensusAges, wanted);
  }, { deep: false, lazy: true });
}
