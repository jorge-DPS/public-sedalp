<script setup lang="ts">
import type { Population } from "~/composables/usePopulation";
import { AREA_SERIES, SEX_SERIES } from "~/utils/chartTokens";
import { ageRows, areaMatrix, joinOldest, municipalName, municipalRows, plain, populationCsv, pyramidFrames, pyramidLead, regionRows, sexMatrix, totalSentence, type MunicipalRow } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Población del departamento o, con `place`, de otro territorio, según la propuesta aprobada el 29/12/2026: total, sexo y área, crecimiento, municipios, pirámide y matriz. */
const props = defineProps<{
  population?: Population | null;
  status: string;
  place?: {
    name: string;
    /** «de la región Amazónica». */
    of: string;
    censuses: Population["censuses"];
    /** Sus municipios, para la descarga. */
    members: Population["municipalities"];
    /** Municipios que se comparan, a quiénes pertenecen y cuál se destaca. */
    rows: MunicipalRow[];
    group: string;
    current?: number;
  };
}>();
defineEmits<{ retry: [] }>();

const censuses = computed(() => props.place?.censuses ?? props.population?.censuses ?? []);
const latest = computed(() => censuses.value.at(-1));
const years = computed(() => censuses.value.map((census) => census.year));
const list = computed(() => new Intl.ListFormat("es", { type: "conjunction" }).format(years.value.map(String)));
const areas = computed(() => areaMatrix(censuses.value));
const municipalities = computed(() => props.place?.rows ?? municipalRows(props.population?.municipalities, censuses.value));
const pyramids = computed(() => joinOldest(pyramidFrames(censuses.value), 80));

function download() {
  const { place } = props;
  const url = URL.createObjectURL(new Blob([place ? populationCsv(censuses.value, [], place.members, place.name) : populationCsv(censuses.value, props.population?.regions, props.population?.municipalities)], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `poblacion-${place ? plain(place.of.replace(/^del? (la )?/, "")).replaceAll(" ", "-") : "la-paz"}-censos-${years.value.join("-")}.csv` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
</script>

<template>
  <div class="@container max-w-[1016px]">
    <h2 v-if="!place" class="text-balance text-[28px] font-semibold leading-tight tracking-[-0.01em] sm:text-4xl">Población del departamento de La Paz</h2>
    <SitdState :ready="Boolean(population)" :status="status" what="la información de población" @retry="$emit('retry')">
      <p v-if="!latest || censuses.length < 2" class="mt-4">Todavía no hay suficientes datos de población publicados.</p>
      <template v-else>
        <p :class="['text-lg leading-relaxed text-body sm:text-xl', place ? '' : 'mt-6']"><b :class="['mb-4 block font-semibold leading-none tracking-[-0.05em] tabular-nums text-brand-navy', place ? 'text-[clamp(3.25rem,16vw,6.25rem)] lg:max-xl:text-[4.5rem]' : 'text-[clamp(3.5rem,17vw,7.375rem)]']">{{ count(latest.population) }}</b>&#32;{{ totalSentence(censuses) }}</p>

        <div :class="['mt-14 grid gap-x-14 gap-y-12 border-t-2 border-brand-navy pt-7 sm:mt-16', place ? '@[30rem]:grid-cols-2' : 'xl:grid-cols-2']">
          <SitdGroupRing :title="`Hombres y mujeres, ${latest.year}`" :rows="sexMatrix(censuses)" :series="SEX_SERIES" />
          <SitdGroupRing :title="`${place ? 'Urbana' : 'Población urbana'} y rural, ${latest.year}`" :rows="areas" :series="AREA_SERIES" />
        </div>

        <SitdGrowth :department="areas" :municipalities="place ? [] : municipalities" :years="years" :place="place?.of.replace(/^del? (la )?/, '')" />
        <SitdBlock v-if="place && municipalities.length === 1" title="Población urbana y rural por municipio" :lead="`Hay un solo municipio, ${municipalName(municipalities[0]!.name)}: sus cifras son las mismas.`" />
        <SitdMunicipalities v-else-if="municipalities.length" :rows="municipalities" :regions="place ? [] : regionRows(population?.regions ?? [])" :years="years" :group="place?.group" :current="place?.current" />
        <SitdPyramids v-if="pyramids.length" :title="`Pirámide poblacional ${list}`" :lead="pyramidLead(censuses)" :frames="pyramids">
          <SitdAgeTable class="mt-10" :rows="ageRows(censuses)" />
        </SitdPyramids>
        <SitdBlock title="Los tres censos en cifras"><SitdPopulationMatrix class="mt-6" title="Población urbana, rural y total en cada censo" :rows="areas" compact /></SitdBlock>

        <div class="mt-14 border-t border-border-soft pt-5 text-sm leading-relaxed text-body">
          <p class="max-w-[90ch]"><b class="font-semibold">Tasa:</b> crecimiento medio de cada año desde el censo anterior; es geométrica y usa las fechas de cada censo. <b class="font-semibold">Porcentaje:</b> parte de la población total de ese año. Según el INE, una localidad es urbana desde 2.000 habitantes; el resto es área rural.</p>
          <p class="mt-2 flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
            <span>Fuente: INE, censos {{ list }}. Elaboración propia.</span>
            <button type="button" class="min-h-11 font-semibold text-brand-navy underline underline-offset-4 hover:text-brand-copper-dark" @click="download">Descargar datos</button>
          </p>
        </div>
      </template>
    </SitdState>
  </div>
</template>
