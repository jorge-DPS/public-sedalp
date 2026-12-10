<script setup lang="ts">
import type { Municipality, TerritoryContext } from "~/types/observatory";
import type { InvestmentPage } from "~/types/observatoryInvestment";

const props = defineProps<{ scope: TerritoryContext; municipalities: readonly Municipality[] }>();

interface PublishedPoa {
  id: number;
  fiscal_year: number;
  title: string | null;
}
interface PoaVersion {
  id: number;
  version_number: number;
  document_type: "initial" | "reformulated";
  published_at: string;
  is_current: boolean;
}
interface PoaDocument {
  id: number;
  title: string | null;
  original_filename: string | null;
}
const { public: { apiBase } } = useRuntimeConfig();
const scopeKey = props.scope.level + ":" + (props.scope.id ?? "all");
const municipalitySelection = shallowRef<number>();
const poaSelection = shallowRef<number>();
const versionSelection = shallowRef<number>();
const municipalityId = computed(() => props.scope.level === "municipality" ? props.scope.id ?? undefined
  : props.municipalities.find(({ id }) => id === municipalitySelection.value)?.id);
const municipalityName = computed(() => props.scope.level === "municipality" ? props.scope.name
  : props.municipalities.find(({ id }) => id === municipalityId.value)?.name);
const poaPath = computed(() => municipalityId.value ? "/public/municipalities/" + municipalityId.value + "/poas" : undefined);

function usePoaRecords<T>(key: string, path: ComputedRef<string | undefined>) {
  const result = useLazyAsyncData(key + ":" + scopeKey, async (_, { signal }) => {
    const url = path.value;
    const records: T[] = [];
    if (!url) return { url, records };
    let page = 1;
    let lastPage: number;
    do {
      const result = await $fetch<InvestmentPage<T>>(url, {
        baseURL: apiBase, signal, retry: 0, timeout: 15000,
        query: { page, per_page: 50 }, headers: { Accept: "application/json" },
      });
      records.push(...result.data);
      lastPage = result.meta.last_page;
    } while (++page <= lastPage);
    return { url, records };
  }, { watch: [path], dedupe: "cancel" });
  const records = computed(() => result.data.value?.url === path.value ? result.data.value?.records ?? [] : []);
  return { records, status: result.status, error: result.error, retry: result.refresh };
}

const { records: poas, status: poaStatus, error: poaError, retry: reloadPoas } = usePoaRecords<PublishedPoa>(
  "observatory-poas", poaPath,
);
const selectedPoa = computed(() => poas.value.find(({ id }) => id === poaSelection.value) ?? poas.value[0]);
const versionPath = computed(() => selectedPoa.value ? poaPath.value + "/" + selectedPoa.value.id + "/versions" : undefined);
const {
  records: versions, status: versionStatus, error: versionError, retry: reloadVersions,
} = usePoaRecords<PoaVersion>("observatory-poa-versions", versionPath);
const selectedVersion = computed(() => versions.value.find(({ id }) => id === versionSelection.value)
  ?? versions.value.find(({ is_current }) => is_current) ?? versions.value[0]);
const documentPath = computed(() => selectedVersion.value ? versionPath.value + "/" + selectedVersion.value.id + "/documents" : undefined);
const {
  records: documents, status: documentStatus, error: documentError, retry: reloadDocuments,
} = usePoaRecords<PoaDocument>("observatory-poa-documents", documentPath);
const boliviaDate = new Intl.DateTimeFormat("es-BO", { dateStyle: "long", timeZone: "America/La_Paz" });

watch(() => props.scope, () => { municipalitySelection.value = undefined; });
watch(municipalityId, () => { poaSelection.value = undefined; });
watch(() => selectedPoa.value?.id, () => { versionSelection.value = undefined; });

function versionLabel(version: PoaVersion) {
  const type = version.document_type === "initial" ? "POA inicial" : "Reformulación";
  return type + " · versión " + version.version_number + (version.is_current ? " · vigente" : "");
}
function publicationDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : boliviaDate.format(date);
}
function downloadUrl(id: number) {
  return apiBase.replace(/\/+$/, "") + documentPath.value + "/" + id + "/file";
}
</script>

<template>
  <section aria-labelledby="municipal-budget-title" class="@container min-w-0 space-y-4 pb-5 text-body">
    <header>
      <h2 id="municipal-budget-title" class="text-xl font-semibold text-heading">Programas de operaciones anuales</h2>
      <p class="mt-2 max-w-3xl text-sm leading-relaxed">Consulta los programas de operaciones anuales publicados por municipio, con la gestión, las versiones y sus documentos.</p>
    </header>

    <div v-if="scope.level !== 'municipality' && municipalities.length" class="max-w-sm text-sm font-semibold text-heading">
      <label for="poa-municipality">Municipio</label>
      <select id="poa-municipality" v-model="municipalitySelection" class="mt-1 block min-h-11 w-full border border-border-soft bg-white px-3 text-sm font-normal">
        <option :value="undefined">Selecciona un municipio de {{ scope.name }}</option>
        <option v-for="municipality in municipalities" :key="municipality.id" :value="municipality.id">{{ municipality.name }}</option>
      </select>
    </div>
    <p v-if="scope.level !== 'municipality' && !municipalities.length" class="border-y border-border-soft py-4 text-sm">No hay municipios disponibles para este territorio.</p>

    <section v-if="municipalityId" aria-labelledby="poa-list-title" class="space-y-4 border border-border-soft bg-white p-4">
      <h3 id="poa-list-title" class="text-lg font-semibold text-heading">POA de {{ municipalityName }}</h3>
      <p v-if="poaStatus === 'pending'" class="text-sm" role="status">Consultando las gestiones publicadas…</p>
      <div v-else-if="poaError" class="text-sm" role="alert">
        No se pudo consultar el POA. <button type="button" class="min-h-10 font-semibold underline" @click="reloadPoas()">Reintentar</button>
      </div>
      <p v-else-if="!selectedPoa" class="text-sm">Este municipio no tiene POA publicado en SIMRED.</p>
      <template v-else>
        <div class="grid gap-3 @min-[30rem]:grid-cols-2">
          <div class="min-w-0 text-sm font-semibold text-heading">
            <label for="poa-fiscal-year">Gestión</label>
            <select
              id="poa-fiscal-year"
              :value="selectedPoa.id"
              class="mt-1 block min-h-11 w-full border border-border-soft bg-white px-3 text-sm font-normal"
              @change="poaSelection = Number(($event.target as HTMLSelectElement).value)"
            >
              <option v-for="poa in poas" :key="poa.id" :value="poa.id">{{ poa.fiscal_year }}<template v-if="poa.title"> · {{ poa.title }}</template></option>
            </select>
          </div>
          <p v-if="versionStatus === 'pending'" class="self-end pb-2 text-sm" role="status">Consultando las versiones…</p>
          <div v-else-if="versionError" class="self-end text-sm" role="alert">
            No se pudieron consultar las versiones. <button type="button" class="min-h-10 font-semibold underline" @click="reloadVersions()">Reintentar</button>
          </div>
          <div v-else-if="selectedVersion" class="min-w-0 text-sm font-semibold text-heading">
            <label for="poa-version">Versión</label>
            <select
              id="poa-version"
              :value="selectedVersion.id"
              class="mt-1 block min-h-11 w-full border border-border-soft bg-white px-3 text-sm font-normal"
              @change="versionSelection = Number(($event.target as HTMLSelectElement).value)"
            >
              <option v-for="version in versions" :key="version.id" :value="version.id">{{ versionLabel(version) }}</option>
            </select>
          </div>
          <p v-else class="self-end pb-2 text-sm">Esta gestión no tiene versiones publicadas.</p>
        </div>
        <div v-if="selectedVersion" class="border-t border-border-soft pt-3">
          <h4 class="font-semibold text-heading">Documentos publicados</h4>
          <p v-if="publicationDate(selectedVersion.published_at)" class="mt-1 text-xs">Versión publicada el {{ publicationDate(selectedVersion.published_at) }}.</p>
          <p v-if="documentStatus === 'pending'" class="py-3 text-sm" role="status">Consultando los documentos…</p>
          <div v-else-if="documentError" class="text-sm" role="alert">
            No se pudieron consultar los documentos. <button type="button" class="min-h-10 font-semibold underline" @click="reloadDocuments()">Reintentar</button>
          </div>
          <p v-else-if="!documents.length" class="py-3 text-sm">Esta versión no tiene documentos publicados.</p>
          <ul v-else class="mt-2 divide-y divide-border-soft">
            <li v-for="document in documents" :key="document.id" class="flex flex-wrap items-center justify-between gap-x-3 py-2 text-sm">
              <span class="min-w-0 break-words">{{ document.title || document.original_filename || "Documento del POA" }}</span>
              <a :href="downloadUrl(document.id)" class="inline-flex min-h-11 items-center font-semibold text-heading underline underline-offset-4">
                Descargar PDF<span class="sr-only"> {{ document.title || document.original_filename || document.id }}</span>
              </a>
            </li>
          </ul>
        </div>
      </template>
    </section>
  </section>
</template>
