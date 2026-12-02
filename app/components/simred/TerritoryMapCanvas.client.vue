<script setup lang="ts">
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { MunicipalityOrigin, TerritoryMapFeature } from '~/types/territory'
import { municipalityMapSelection, territoryColor, territoryLink } from '~/utils/maps/territory'

const props = defineProps<{
  features: TerritoryMapFeature[]
  highlighted?: number
  selectedMunicipalityId?: number
  reset: number
  previewMembers?: boolean
  memberOrigin?: MunicipalityOrigin
  compact?: boolean
}>()
const emit = defineEmits<{ select: [entry: TerritoryMapFeature]; preview: [id: number] }>()
const host = useTemplateRef<HTMLDivElement>('host')
const tileError = shallowRef(false)
let map: L.Map | undefined
let observer: ResizeObserver | undefined
let group: L.FeatureGroup | undefined
const boundaries = new Map<L.Path, TerritoryMapFeature>()

function selected(entry: TerritoryMapFeature) {
  return entry.level === 'municipalities' && (entry.outline || entry.territoryId === props.selectedMunicipalityId)
}

function style(entry: TerritoryMapFeature, highlighted = entry.territoryId === props.highlighted): L.PathOptions {
  if (selected(entry)) {
    return { color: municipalityMapSelection.stroke, fillColor: municipalityMapSelection.fill, weight: 3.5, fill: true, fillOpacity: entry.outline ? 0.48 : 0.62 }
  }
  if (entry.outline) {
    return { color: '#1d2532', dashArray: '6 4', weight: 2.5, fill: false }
  }
  const color = territoryColor(entry.feature.properties.color)
  return { color, fillColor: color, weight: highlighted ? 3 : 1.6, fillOpacity: highlighted ? 0.48 : 0.31 }
}

function fit() {
  if (!map) return
  const bounds = group?.getBounds()
  if (bounds?.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 13, animate: false })
  else map.setView([-15.6, -68.1], 7, { animate: false })
}

function draw() {
  if (!map) return
  group?.remove()
  boundaries.clear()
  group = L.featureGroup().addTo(map)

  for (const entry of props.features) {
    group.addLayer(L.geoJSON(entry.feature, {
      interactive: !entry.outline,
      style: style(entry),
      onEachFeature: (_feature, target) => {
        if (entry.outline || !(target instanceof L.Path)) return
        boundaries.set(target, entry)
        const label = document.createElement('span')
        const { name, province_name, region_name } = entry.feature.properties
        label.textContent = [name, province_name, region_name].filter(Boolean).join(' · ')
        target.bindTooltip(label, { sticky: true, direction: 'top' })
        target.on({
          mouseover: () => target.setStyle(style(entry, true)),
          mouseout: () => target.setStyle(style(entry)),
        })
        if (props.previewMembers) {
          const summary = document.createElement('div')
          const heading = document.createElement('strong')
          const details = document.createElement('p')
          const link = document.createElement('a')
          heading.textContent = name
          details.textContent = [province_name, region_name].filter(Boolean).join(' · ')
          link.href = territoryLink(entry.level, entry.territoryId, props.memberOrigin)
          link.textContent = 'Ver ficha municipal'
          link.className = 'font-semibold underline underline-offset-4'
          link.addEventListener('click', (event) => {
            if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
              event.preventDefault()
              emit('select', entry)
            }
          })
          summary.append(heading, details, link)
          target.on('click', () => emit('preview', entry.territoryId))
          target.bindPopup(summary, { className: 'territorial-popup' })
        } else {
          target.on('click', () => emit('select', entry))
        }
      },
    }))
  }

  fit()
}

onMounted(() => {
  if (!host.value) return
  map = L.map(host.value, { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false })
    .setView([-15.6, -68.1], 7)
  map.zoomControl.setPosition('topright')
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).on('tileerror', () => { tileError.value = true }).addTo(map)
  L.control.scale({ imperial: false }).addTo(map)
  observer = new ResizeObserver(() => map?.invalidateSize({ pan: false }))
  observer.observe(host.value)
  draw()
})

watch(() => props.features, draw, { flush: 'post' })
watch(() => [props.highlighted, props.selectedMunicipalityId], () => {
  for (const [path, entry] of boundaries) {
    path.setStyle(style(entry))
    if (selected(entry)) path.bringToFront()
    else if (!props.selectedMunicipalityId) path.closePopup()
  }
})
watch(() => props.reset, fit)
onBeforeUnmount(() => {
  observer?.disconnect()
  map?.remove()
  boundaries.clear()
})
</script>

<template>
  <div class="relative isolate min-w-0">
    <div ref="host" class="w-full bg-[#e7ede7] font-sans" :class="compact ? 'h-[380px] sm:h-[470px]' : 'h-[470px] sm:h-[620px]'" role="region" aria-label="Mapa de límites territoriales publicados" />
    <p v-if="tileError" role="status" class="pointer-events-none absolute bottom-8 left-3 right-3 z-[500] w-fit max-w-[calc(100%-1.5rem)] rounded bg-white px-3 py-2 text-xs text-heading">
      El mapa base no pudo cargar algunas imágenes.
    </p>
  </div>
</template>
<style scoped>
:deep(.leaflet-bar) {
  overflow: hidden;
  border: 1px solid rgb(29 37 50 / 20%);
  border-radius: .55rem;
  box-shadow: 0 4px 12px rgb(29 37 50 / 10%);
}
:deep(.territorial-popup .leaflet-popup-content-wrapper) { border-radius: .7rem; }
:deep(.territorial-popup .leaflet-popup-content) { color: #1d2532; line-height: 1.45; }
</style>
