<script setup lang="ts">
import type { MunicipalityOrigin } from '~/types/territory'
import { territoryLink, territoryScope } from '~/utils/maps/territory'

const props = defineProps<{ municipalityId: number; municipalityName: string; origin?: MunicipalityOrigin; groupName?: string }>()
const selectId = useId()
const { data: municipalities, status, error, refresh } = useMunicipalityCatalog(props.origin ? territoryScope(props.origin.level, props.origin.id) : {})
const loading = computed(() => status.value === 'pending' || status.value === 'idle')

function changeMunicipality(event: Event) {
  const id = Number((event.target as HTMLSelectElement).value)
  if (id !== props.municipalityId && municipalities.value?.some((item) => item.id === id)) {
    void navigateTo(territoryLink('municipalities', id, props.origin))
  }
}
</script>

<template>
  <div>
    <label :for="selectId" class="block text-sm font-semibold text-heading">Cambiar municipio</label>
    <p v-if="groupName" class="mt-1 text-xs leading-5 text-body">{{ origin?.level === 'regions' ? 'Región' : 'Provincia' }} · {{ groupName }}</p>
    <select
      :id="selectId"
      class="mt-2 min-h-11 w-full rounded-md border border-brand-navy/20 bg-white px-3 text-sm text-heading disabled:bg-surface-soft"
      :value="municipalityId"
      :disabled="loading || !!error || (municipalities?.length ?? 0) < 2"
      @change="changeMunicipality"
    >
      <option v-if="!municipalities?.some((item) => item.id === municipalityId)" :value="municipalityId">{{ municipalityName }}</option>
      <option v-for="item in municipalities" :key="item.id" :value="item.id">{{ item.name }}</option>
    </select>
    <p v-if="loading" class="mt-2 text-xs" role="status">Cargando municipios…</p>
    <div v-else-if="error" class="mt-2 text-xs" role="alert">
      No se pudo consultar el listado de municipios.
      <button type="button" class="inline-flex min-h-9 items-center font-semibold text-heading underline" @click="refresh()">Reintentar</button>
    </div>
  </div>
</template>
