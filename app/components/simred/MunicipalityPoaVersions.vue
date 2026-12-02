<script setup lang="ts">
import type { MunicipalPoaVersion } from '~/types/municipal'
import { municipalPublicationDate } from '~/utils/municipal'

const props = defineProps<{ municipalityId: number; poaId: number }>()
const path = '/public/municipalities/' + props.municipalityId + '/poas/' + props.poaId + '/versions'
const { data: versions, pending, error, refresh } = usePublicCatalog<MunicipalPoaVersion>(path)
const selection = shallowRef<number>()
const selected = computed(() => versions.value?.find((item) => item.id === selection.value) ?? versions.value?.find((item) => item.is_current) ?? versions.value?.[0])
function selectVersion(event: Event) {
  selection.value = Number((event.target as HTMLSelectElement).value)
}
function versionLabel(item: MunicipalPoaVersion) {
  return (item.document_type === 'initial' ? 'POA inicial' : 'Reformulación') + ' · versión ' + item.version_number + (item.is_current ? ' · vigente' : '')
}
</script>

<template>
  <div class="border-t border-border-soft px-5 py-4">
    <p v-if="pending" class="text-sm" role="status">Cargando versiones publicadas…</p>
    <div v-else-if="error" class="text-sm" role="alert">
      <p>No se pudieron consultar las versiones.</p>
      <button type="button" class="min-h-11 font-semibold text-heading underline" @click="refresh()">Reintentar versiones</button>
    </div>
    <p v-else-if="!selected" class="text-sm" role="status">No hay versiones publicadas.</p>
    <template v-else>
      <label class="flex w-fit max-w-full flex-col gap-2 text-xs font-semibold text-heading">
        Versión del POA
        <select class="min-h-11 max-w-full rounded-md border border-brand-navy/25 bg-white px-3 text-sm" :value="selected.id" @change="selectVersion">
          <option v-for="item in versions" :key="item.id" :value="item.id">{{ versionLabel(item) }}</option>
        </select>
      </label>
      <p v-if="municipalPublicationDate(selected.published_at)" class="mt-3 text-xs">Publicada el {{ municipalPublicationDate(selected.published_at) }}.</p>
      <MunicipalityPoaDocuments :key="selected.id" :path="path + '/' + selected.id + '/documents'" />
    </template>
  </div>
</template>
