<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import type { MunicipalityOrigin, Territory, TerritoryLevel } from '~/types/territory'
import { territoryColor, territoryLink } from '~/utils/maps/territory'
import { normalizeMapSearch } from '~/utils/maps/presentation'

const props = defineProps<{
  items: Territory[]
  level: TerritoryLevel
  label: string
  loading?: boolean
  error?: boolean
  colored?: boolean
  origin?: MunicipalityOrigin
}>()
const emit = defineEmits<{ retry: []; highlight: [territoryId?: number] }>()
const search = shallowRef('')
const searchId = useId()
const filtered = computed(() => {
  const query = normalizeMapSearch(search.value)
  return props.items.filter((item) => normalizeMapSearch(item.name).includes(query))
})
</script>

<template>
  <aside class="flex min-w-0 flex-col bg-white px-4 py-4 sm:px-5" :aria-label="label">
    <h3 class="text-base font-semibold">{{ label }}</h3>
    <label :for="searchId" class="mt-3 block text-xs font-semibold text-heading">Buscar por nombre</label>
    <input
      :id="searchId"
      v-model="search"
      type="search"
      name="buscar-territorio"
      maxlength="150"
      autocomplete="off"
      placeholder="Escribe un nombre…"
      class="mt-1.5 min-h-11 w-full rounded-sm border border-brand-gray px-3 text-sm text-heading placeholder:text-muted"
    >
    <p v-if="loading" role="status" class="mt-4 text-sm">Cargando territorios…</p>
    <div v-else-if="error" class="mt-4 text-sm" role="alert">
      <p>No se pudo cargar el listado.</p>
      <button type="button" class="mt-2 min-h-11 font-semibold text-heading underline" @click="emit('retry')">Reintentar</button>
    </div>
    <template v-else>
      <p role="status" class="mt-3 text-xs text-body">{{ filtered.length }} de {{ items.length }} resultados</p>
      <p v-if="!filtered.length" class="mt-4 text-sm">{{ search ? 'No encontramos coincidencias.' : 'No hay territorios disponibles.' }}</p>
      <ul v-else class="mt-2 max-h-72 divide-y divide-border-soft overflow-y-auto overscroll-contain border-y border-border-soft lg:max-h-96">
        <li v-for="item in filtered" :key="item.id">
          <NuxtLink
            :to="territoryLink(level, item.id, origin)"
            no-prefetch
            class="flex min-h-11 items-center gap-2 px-1.5 text-sm font-medium text-heading hover:bg-surface-soft hover:underline focus-visible:outline-offset-[-3px]"
            @mouseenter="emit('highlight', item.id)"
            @mouseleave="emit('highlight')"
            @focus="emit('highlight', item.id)"
            @blur="emit('highlight')"
          >
            <span v-if="colored" class="size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: territoryColor(item.color) }" aria-hidden="true" />
            <span class="min-w-0 flex-1 break-words">{{ item.name }}</span>
            <ChevronRight class="size-4 shrink-0" aria-hidden="true" />
          </NuxtLink>
        </li>
      </ul>
    </template>
  </aside>
</template>
