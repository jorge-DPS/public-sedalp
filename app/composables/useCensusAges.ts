import { sumAges, type MunicipalAges } from "~/utils/territoryCensus";

let loaded: Promise<MunicipalAges[]> | undefined;

/**
 * Habitantes por sexo y edad de un conjunto de municipios, por censo.
 * El navegador pide la lista una sola vez por visita; el servidor, en cada página, y entrega nada más que la suma.
 */
export function useCensusAges(ids: () => readonly number[]) {
  const api = useSimredApi();
  const load = () => api.get<{ data: MunicipalAges[] }>("/public/population/municipalities", {}).then(({ data }) => data);
  return useAsyncData(() => `sitd:edades:${ids().join("-")}`, async () => {
    const wanted = ids();
    if (!wanted.length) return null;
    if (import.meta.server) return sumAges(await load(), wanted);
    // Si falla no se guarda: «Reintentar» vuelve a pedirla.
    loaded ??= load().catch((error) => { loaded = undefined; throw error; });
    return sumAges(await loaded, wanted);
  }, { deep: false, lazy: true });
}
