<script setup lang="ts">
import { Layers3, LocateFixed, Maximize2, Minimize2, X } from '@lucide/vue'
import type { MapCatalog } from '~/types/maps'
import type { MunicipalityOrigin, TerritoryFeature, TerritoryLevel, TerritoryMapFeature } from '~/types/territory'
import { municipalityMapSelection, territoryLevels, territoryLink } from '~/utils/maps/territory'

const props = defineProps<{ level: TerritoryLevel; territoryId?: number; memberIds?: number[]; catalogIds?: number[]; highlighted?: number; memberOrigin?: MunicipalityOrigin; compact?: boolean }>()
const primary = useTerritoryBoundaries(props.level)
const members = props.territoryId && props.level !== 'municipalities' ? useTerritoryBoundaries('municipalities') : undefined
const { data: layerCatalog } = useApi<MapCatalog>('/public/map-layers', {
  query: { category: 'boundaries', per_page: 50 },
  server: false,
  lazy: true,
})
const root = useTemplateRef<HTMLElement>('root')
const fullscreen = shallowRef(false)
const canFullscreen = shallowRef(false)
const fullscreenError = shallowRef(false)
const reset = shallowRef(0)
const selectedMunicipalityId = shallowRef<number>()
const legendId = useId()

function availableFeatures(features: TerritoryFeature[], level: TerritoryLevel, ids?: number[]): TerritoryMapFeature[] {
  const allowed = ids && new Set(ids)
  return features.flatMap((feature) => {
    const territoryId = feature.properties?.[territoryLevels[level].id]
    if (!territoryId || (allowed && !allowed.has(territoryId))) return []
    return [{ territoryId, feature, level }]
  })
}

const features = computed(() => {
  const ids = props.territoryId ? [props.territoryId] : props.catalogIds
  const base = availableFeatures(primary.data.value?.features ?? [], props.level, ids)
  if (!props.territoryId) return base
  const municipalities = availableFeatures(members?.data.value?.features ?? [], 'municipalities', props.memberIds ?? [])
  return [...municipalities, ...base.map((feature) => ({ ...feature, outline: true }))]
})
const lastPublication = computed(() => {
  if (!features.value.length || !layerCatalog.value) return ''
  const layers = new Map(layerCatalog.value.data.map((layer) => [layer.id, layer.published_at]))
  const dates = features.value.map(({ feature }) => {
    const layerId = feature.properties.layer_id
    return layerId == null ? NaN : Date.parse(layers.get(layerId) ?? '')
  })
  if (dates.some((date) => !Number.isFinite(date))) return ''
  return new Intl.DateTimeFormat('es-BO', { timeZone: 'America/La_Paz', dateStyle: 'long' }).format(Math.max(...dates))
})
const hasOutline = computed(() => features.value.some((feature) => feature.outline))
const hasParentOutline = computed(() => props.level !== 'municipalities' && hasOutline.value)
const selectedMunicipality = computed(() => features.value.find((entry) =>
  entry.level === 'municipalities' && (entry.outline || entry.territoryId === selectedMunicipalityId.value),
))
const hasCatalogColors = computed(() => features.value.some((entry) => !entry.outline))
const catalogLegend = computed(() => props.level === 'municipalities' || members ? 'Municipios' : territoryLevels[props.level].label)
const hasMissingGeometry = computed(() => {
  if (props.territoryId && !hasOutline.value) return true
  const catalog = props.territoryId ? props.memberIds : props.catalogIds
  const shown = new Set(features.value.filter((feature) => !feature.outline).map((feature) => feature.territoryId))
  return !!catalog?.some((id) => !shown.has(id))
})
const fetching = computed(() => [primary.status.value, members?.status.value].some((status) => status === 'pending' || status === 'idle'))
const failed = computed(() => !!primary.error.value || !!members?.error.value)

function retry() {
  if (primary.error.value) void primary.refresh()
  if (members?.error.value) void members.refresh()
}
function select(entry: TerritoryMapFeature) {
  if (!entry.outline) void navigateTo(territoryLink(entry.level, entry.territoryId, props.memberOrigin))
}
function syncFullscreen() {
  fullscreen.value = document.fullscreenElement === root.value
}
async function toggleFullscreen() {
  fullscreenError.value = false
  try {
    if (fullscreen.value) await document.exitFullscreen()
    else await root.value?.requestFullscreen()
  } catch {
    fullscreenError.value = true
  }
}
onMounted(() => {
  canFullscreen.value = document.fullscreenEnabled && typeof root.value?.requestFullscreen === 'function'
  document.addEventListener('fullscreenchange', syncFullscreen)
})
onBeforeUnmount(() => document.removeEventListener('fullscreenchange', syncFullscreen))
</script>

<template>
  <section ref="root" class="flex min-w-0 flex-col bg-white" aria-label="Cartografía territorial">
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border-soft bg-surface-soft px-4 py-2.5">
      <p class="flex items-center gap-2 text-sm font-semibold text-heading"><Layers3 class="size-4 text-brand-copper-dark" aria-hidden="true" /> Límites territoriales publicados</p>
      <div class="flex flex-wrap gap-x-3">
        <button type="button" class="flex min-h-10 items-center gap-1.5 text-xs font-semibold text-heading underline underline-offset-4 disabled:opacity-50" :disabled="!features.length" @click="reset++">
          <LocateFixed class="size-4" aria-hidden="true" /> Encuadrar mapa
        </button>
        <button v-if="canFullscreen" type="button" class="flex min-h-10 items-center gap-1.5 text-xs font-semibold text-heading underline underline-offset-4" @click="toggleFullscreen">
          <Minimize2 v-if="fullscreen" class="size-4" aria-hidden="true" />
          <Maximize2 v-else class="size-4" aria-hidden="true" />
          {{ fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa' }}
        </button>
      </div>
    </div>
    <p v-if="fullscreenError" role="alert" class="bg-white px-4 py-3 text-sm">No se pudo abrir el mapa a pantalla completa.</p>
    <ClientOnly>
      <LazyTerritoryMapCanvas
        :features="features"
        :highlighted="highlighted"
        :selected-municipality-id="selectedMunicipalityId"
        :reset="reset"
        :preview-members="!!members"
        :member-origin="memberOrigin"
        :compact="compact"
        @select="select"
        @preview="selectedMunicipalityId = $event"
      />
      <template #fallback>
        <div class="grid place-items-center bg-surface-soft p-4 text-sm" :class="compact ? 'h-[380px] sm:h-[470px]' : 'h-[470px] sm:h-[620px]'" role="status">Preparando mapa…</div>
      </template>
    </ClientOnly>
    <section v-if="features.length" :aria-labelledby="legendId" class="border-t border-border-soft bg-white px-4 py-3.5 sm:px-5">
      <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h3 :id="legendId" class="text-sm font-semibold text-heading">Leyenda del mapa</h3>
        <button v-if="selectedMunicipalityId" type="button" class="inline-flex min-h-8 items-center gap-1.5 rounded-button text-xs font-medium text-heading underline underline-offset-4" @click="selectedMunicipalityId = undefined">
          <X class="size-3.5" aria-hidden="true" /> Quitar selección
        </button>
      </div>
      <ul class="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs leading-5 text-heading">
        <li v-if="selectedMunicipality" class="inline-flex min-w-0 max-w-full items-start gap-2 rounded-md bg-teal-50 px-2 py-1 font-medium">
          <span class="mt-0.5 size-4 shrink-0 rounded-sm border-2" :style="{ backgroundColor: municipalityMapSelection.fill, borderColor: municipalityMapSelection.stroke }" aria-hidden="true" />
          <span role="status">Municipio seleccionado · {{ selectedMunicipality.feature.properties.name }}</span>
        </li>
        <li v-if="hasParentOutline" class="inline-flex items-center gap-2">
          <span class="size-4 shrink-0 rounded-sm border-2 border-dashed border-brand-navy" aria-hidden="true" />
          {{ level === 'regions' ? 'Límite regional' : 'Límite provincial' }}
        </li>
        <li v-if="hasCatalogColors" class="inline-flex items-center gap-2">
          <span class="inline-flex -space-x-1" aria-hidden="true">
            <span class="size-3.5 rounded-sm border border-[#66836e] bg-[#cfdfcf]" />
            <span class="size-3.5 rounded-sm border border-[#937d48] bg-[#e7d8ad]" />
          </span>
          {{ catalogLegend }} · color por territorio
        </li>
      </ul>
    </section>
    <div class="min-h-10 border-t border-border-soft bg-surface-soft px-4 py-2.5 text-xs leading-5 text-body sm:px-5">
      <p v-if="fetching" role="status">Cargando límites publicados…</p>
      <div v-else-if="failed" role="alert" class="flex flex-wrap items-center justify-between gap-2">
        <p>No se pudieron cargar todos los límites. Puedes consultar los territorios en el listado.</p>
        <button type="button" class="min-h-9 font-semibold text-heading underline underline-offset-4" @click="retry">Reintentar mapa</button>
      </div>
      <p v-else-if="!features.length" role="status">Aún no hay límites publicados para esta consulta.</p>
      <p v-else-if="hasMissingGeometry" role="status">La cobertura cartográfica es parcial. Consulta los demás territorios en el listado.</p>
      <p v-if="lastPublication">Última publicación de los límites mostrados: {{ lastPublication }}.</p>
      <p v-else-if="features.length && !fetching && !failed && !hasMissingGeometry">Límites publicados por SEDALP.</p>
    </div>
  </section>
</template>

<style scoped>
section:fullscreen {
  overflow: auto;
  padding: 1rem;
  background: white;
}
</style>
