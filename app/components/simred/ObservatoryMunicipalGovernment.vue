<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import type { TerritoryContext } from "~/types/observatory";

const props = defineProps<{ scope: TerritoryContext; budgetLink: RouteLocationRaw }>();

interface PublishedTerm {
  id: number;
  municipality_id: number;
  label: string;
}

interface PublishedAuthority {
  id: number;
  municipality_id: number;
  municipal_term_id: number;
  full_name: string;
  position_title: string | null;
  role: "mayor" | "council_member";
  is_current: boolean;
  has_photo: boolean;
  photo_url: string | null;
}

interface PublishedPage<T> {
  data: T[];
  meta: { last_page: number };
}

const { public: { apiBase } } = useRuntimeConfig();
const source = apiBase.replace(/\/+$/, "");
const sectionTitleId = useId();
const municipalityId = computed(() => props.scope.level === "municipality" ? props.scope.id : null);
const termPath = computed(() => municipalityId.value === null ? undefined : "/public/municipalities/" + municipalityId.value + "/terms");
const selectedTermId = shallowRef<number>();
const failedPortraits = shallowRef(new Set<number>());
watch(municipalityId, () => {
  selectedTermId.value = undefined;
  failedPortraits.value = new Set();
});

function usePublishedRecords<T>(key: string, path: ComputedRef<string | undefined>) {
  const requestKey = computed(() => key + ":" + (path.value ?? "sin-seleccion"));
  const request = useLazyAsyncData(requestKey, async (_app, { signal }) => {
    const url = path.value;
    const records: T[] = [];
    if (!url) return { url, records };

    let page = 1;
    let lastPage: number;
    do {
      const result = await $fetch<PublishedPage<T>>(url, {
        baseURL: apiBase,
        query: { page, per_page: 50 },
        headers: { Accept: "application/json" },
        signal, timeout: 15000, retry: 0,
      });
      records.push(...result.data);
      lastPage = result.meta.last_page;
    } while (++page <= lastPage);

    return { url, records };
  }, { dedupe: "cancel", deep: false });
  const current = computed(() => request.data.value?.url === path.value);
  const records = computed(() => current.value ? request.data.value?.records ?? [] : []);
  const status = computed(() => request.status.value === "success" && !current.value ? "pending" : request.status.value);
  return { records, status, retry: request.refresh };
}

const { records: terms, status: termStatus, retry: reloadTerms } = usePublishedRecords<PublishedTerm>("simred-gobierno-gestiones", termPath);
const publishedTerms = computed(() => terms.value.filter((term) => term.municipality_id === municipalityId.value));
const selectedTerm = computed(() => publishedTerms.value.find(({ id }) => id === selectedTermId.value) ?? publishedTerms.value[0]);
const authorityPath = computed(() => termPath.value && selectedTerm.value
  ? termPath.value + "/" + selectedTerm.value.id + "/authorities" : undefined);
const {
  records: authorities, status: authorityStatus, retry: reloadAuthorities,
} = usePublishedRecords<PublishedAuthority>("simred-gobierno-autoridades", authorityPath);

const people = computed(() => authorities.value.filter((item) =>
  item.municipality_id === municipalityId.value && item.municipal_term_id === selectedTerm.value?.id,
).map((item) => ({
  ...item,
  title: item.position_title || (item.role === "mayor" ? "Titular de la alcaldía" : "Integrante del concejo"),
  portrait: item.has_photo && item.photo_url && !failedPortraits.value.has(item.id)
    ? source + "/public/municipalities/" + item.municipality_id + "/authorities/" + item.id + "/photo"
    : undefined,
})));
const mayors = computed(() => people.value.filter(({ role }) => role === "mayor"));
const council = computed(() => people.value.filter(({ role }) => role === "council_member"));

function chooseTerm(event: Event): void {
  const select = event.target;
  if (select instanceof HTMLSelectElement) selectedTermId.value = Number(select.value);
}

function hidePortrait(id: number): void {
  failedPortraits.value = new Set(failedPortraits.value).add(id);
}
</script>

<template>
  <section :aria-labelledby="sectionTitleId" class="min-w-0 space-y-4 pb-5 text-body">
    <header>
      <h2 :id="sectionTitleId" class="text-xl font-semibold text-heading">Gobierno municipal</h2>
      <p v-if="municipalityId === null" class="mt-2 text-sm leading-relaxed">
        Selecciona un municipio en el mapa o en el directorio para consultar sus autoridades.
      </p>
      <p v-else class="mt-2 text-sm leading-relaxed">Consulta las autoridades publicadas por gestión para {{ scope.name }}.</p>
    </header>

    <template v-if="municipalityId !== null">
      <p v-if="termStatus === 'pending' || termStatus === 'idle'" role="status" class="text-sm">Cargando gestiones municipales…</p>
      <div v-else-if="termStatus === 'error'" class="border-l-2 border-brand-copper bg-surface-soft px-3 py-2 text-sm">
        <p role="alert">No se pudieron consultar las gestiones municipales.</p>
        <button type="button" class="min-h-11 font-semibold text-heading underline" @click="reloadTerms()">
          Reintentar gestiones
        </button>
      </div>
      <p v-else-if="!selectedTerm" role="status" class="border-l-2 border-border-soft bg-surface-soft p-3 text-sm">
        Este municipio todavía no tiene gestiones con autoridades publicadas.
      </p>
      <template v-else>
        <label class="block max-w-sm space-y-1.5 text-sm font-semibold text-heading">
          <span>Gestión municipal</span>
          <select
            :value="selectedTerm.id"
            class="block min-h-11 w-full min-w-0 border border-brand-navy/25 bg-white px-3 text-sm font-normal focus-visible:outline-2 focus-visible:outline-offset-2"
            @change="chooseTerm"
          >
            <option v-for="term in publishedTerms" :key="term.id" :value="term.id">{{ term.label }}</option>
          </select>
        </label>

        <p v-if="authorityStatus === 'error'" class="border-l-2 border-brand-copper bg-surface-soft px-3 py-2 text-sm">
          <span role="alert">No se pudieron consultar las autoridades de esta gestión.</span>
          <button type="button" class="block min-h-11 font-semibold text-heading underline" @click="reloadAuthorities()">
            Reintentar autoridades
          </button>
        </p>
        <p v-else-if="authorityStatus !== 'success'" role="status" class="text-sm">Cargando autoridades municipales…</p>
        <p v-else-if="!people.length" role="status" class="border-l-2 border-border-soft bg-surface-soft p-3 text-sm">
          Esta gestión todavía no tiene autoridades publicadas.
        </p>
        <template v-else>
          <section class="border-t border-border-soft pt-3">
            <h3 class="text-base font-semibold text-heading">Alcaldía</h3>
            <ul v-if="mayors.length" class="mt-2 divide-y divide-border-soft border-b border-border-soft">
              <li v-for="item in mayors" :key="item.id" class="flex min-w-0 items-start gap-3 py-2.5">
                <img v-if="item.portrait" :src="item.portrait" alt="" width="48" height="48" loading="lazy" decoding="async" class="size-12 shrink-0 rounded-xs object-cover" @error="hidePortrait(item.id)">
                <div class="min-w-0">
                  <p class="wrap-break-word font-semibold text-heading">{{ item.full_name }}</p>
                  <p class="mt-0.5 text-sm">{{ item.title }}<span v-if="item.is_current"> · En funciones</span></p>
                </div>
              </li>
            </ul>
            <p v-else class="mt-1 text-sm">La alcaldía de esta gestión todavía no tiene un titular publicado.</p>
          </section>

          <section class="min-w-0">
            <h3 class="text-base font-semibold text-heading">Concejo municipal</h3>
            <table v-if="council.length" class="mt-2 w-full table-fixed border-collapse text-left text-sm">
              <caption class="sr-only">Autoridades del Concejo municipal de {{ scope.name }} · {{ selectedTerm.label }}</caption>
              <thead class="border-y border-border-soft bg-surface-soft text-xs font-semibold text-heading">
                <tr>
                  <th scope="col" class="w-[48%] px-2 py-2">Nombre</th>
                  <th scope="col" class="w-[32%] px-2 py-2">Cargo</th>
                  <th scope="col" class="w-[20%] px-2 py-2">Estado</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-soft border-b border-border-soft">
                <tr v-for="item in council" :key="item.id">
                  <th scope="row" class="px-2 py-2.5 text-left align-top font-medium text-heading">
                    <span class="flex min-w-0 flex-wrap items-center gap-1.5 sm:flex-nowrap">
                      <img v-if="item.portrait" :src="item.portrait" alt="" width="32" height="32" loading="lazy" decoding="async" class="size-8 shrink-0 rounded-xs object-cover" @error="hidePortrait(item.id)">
                      <span class="min-w-0 wrap-break-word">{{ item.full_name }}</span>
                    </span>
                  </th>
                  <td class="wrap-break-word px-2 py-2.5 align-top">{{ item.title }}</td>
                  <td class="wrap-break-word px-2 py-2.5 align-top">{{ item.is_current ? "En funciones" : "Registro publicado" }}</td>
                </tr>
              </tbody>
            </table>
            <p v-else class="mt-1 text-sm">El concejo de esta gestión todavía no tiene integrantes publicados.</p>
          </section>
          <p class="text-xs">Fuente de autoridades y cargos publicados por SEDALP.</p>
        </template>
      </template>
    </template>

    <NuxtLink :to="budgetLink" no-prefetch class="inline-flex min-h-11 items-center font-semibold text-heading underline underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-3">
      Consultar POA y documentos publicados
    </NuxtLink>
  </section>
</template>
