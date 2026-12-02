<script setup lang="ts">
import { Landmark } from '@lucide/vue'
import type { MunicipalTerm } from '~/types/municipal'

const props = defineProps<{ municipalityId: number }>()
const terms = usePublicCatalog<MunicipalTerm>('/public/municipalities/' + props.municipalityId + '/terms')
const choice = shallowRef<number>()
const term = computed(() => terms.data.value?.find((item) => item.id === choice.value) ?? terms.data.value?.[0])
</script>

<template>
  <section class="min-w-0 overflow-hidden rounded-lg border border-border-soft bg-white" aria-labelledby="municipal-authorities">
    <header class="flex items-center gap-2.5 border-b border-border-soft bg-brand-cream/45 px-4 py-3">
      <Landmark class="size-4 shrink-0 text-brand-copper-dark" aria-hidden="true" />
      <h2 id="municipal-authorities" class="scroll-mt-24 text-base font-semibold">Autoridades municipales</h2>
    </header>
    <div class="px-4 py-3">
      <p v-if="terms.pending.value" class="text-sm" role="status">Cargando gestiones…</p>
      <div v-else-if="terms.error.value" class="text-sm" role="alert">
        <p>No se pudieron consultar las gestiones.</p>
        <button type="button" class="min-h-11 font-semibold text-heading underline" @click="terms.refresh()">Reintentar gestiones</button>
      </div>
      <template v-else-if="term">
        <label v-if="terms.data.value && terms.data.value.length > 1" class="flex w-full flex-col gap-1.5 text-xs font-semibold text-heading">
          Gestión municipal
          <select
            class="min-h-10 w-full rounded-md border border-brand-navy/20 bg-white px-2 text-sm"
            :value="term.id"
            @change="choice = Number(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="item in terms.data.value" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
        </label>
        <p v-else class="text-xs font-medium text-body">{{ term.label }}</p>
        <MunicipalityAuthorities :key="municipalityId + ':' + term.id" :municipality-id="municipalityId" :term-id="term.id" />
      </template>
      <p v-else class="text-sm" role="status">Aún no hay autoridades publicadas para este municipio.</p>
    </div>
  </section>
</template>
