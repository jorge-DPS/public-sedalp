<script setup lang="ts">
import type { MunicipalPoa } from '~/types/municipal'

const props = defineProps<{ municipalityId: number }>()
const poas = usePublicCatalog<MunicipalPoa>('/public/municipalities/' + props.municipalityId + '/poas')
const openPoa = shallowRef<number>()
const emit = defineEmits<{ availability: [municipalityId?: number] }>()

watch(() => poas.data.value?.length, (count) => {
  emit('availability', count ? props.municipalityId : undefined)
}, { immediate: true })

function togglePoa(event: Event, id: number) {
  if ((event.target as HTMLDetailsElement).open) openPoa.value = id
  else if (openPoa.value === id) openPoa.value = undefined
}
</script>

<template>
  <section v-if="poas.pending.value || poas.error.value || poas.data.value?.length" class="border-t border-border-soft py-6 sm:py-8" aria-labelledby="municipal-poas">
    <h2 id="municipal-poas" tabindex="-1" class="scroll-mt-24 text-xl font-semibold tracking-tight">
      Documentación municipal
    </h2>
    <p v-if="poas.pending.value" class="mt-3 text-sm" role="status">Cargando planes operativos anuales…</p>
    <div v-else-if="poas.error.value" class="mt-3 text-sm" role="alert">
      <p>No se pudieron consultar los planes operativos anuales.</p>
      <button type="button" class="min-h-11 font-semibold text-heading underline" @click="poas.refresh()">Reintentar planes</button>
    </div>
    <ul v-else class="mt-3 divide-y divide-border-soft border-y border-border-soft">
      <li v-for="item in poas.data.value" :key="item.id">
        <details name="planes-municipales" class="bg-white" @toggle="togglePoa($event, item.id)">
          <summary class="min-h-11 cursor-pointer px-2 py-3 text-sm font-medium text-heading hover:bg-surface-soft">
            {{ item.fiscal_year }} · {{ item.title }}
          </summary>
          <MunicipalityPoaVersions v-if="openPoa === item.id" :key="item.id" :municipality-id="municipalityId" :poa-id="item.id" />
        </details>
      </li>
    </ul>
  </section>
</template>
