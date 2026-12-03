<script setup lang="ts">
import type { MunicipalAuthority } from '~/types/municipal'

const props = defineProps<{ municipalityId: number; termId: number }>()
const { public: { apiBase } } = useRuntimeConfig()
const path = '/public/municipalities/' + props.municipalityId
const { data: authorities, pending, error, refresh } = usePublicCatalog<MunicipalAuthority>(path + '/terms/' + props.termId + '/authorities')
const groups = computed(() => {
  const people = authorities.value ?? []
  return [
    { role: 'mayor', label: 'Alcaldía', fallback: 'Titular de la alcaldía', people: people.filter((item) => item.role === 'mayor') },
    { role: 'council_member', label: 'Concejo municipal', fallback: 'Integrante del concejo', people: people.filter((item) => item.role === 'council_member') },
  ].filter((group) => group.people.length)
})
const failedPhotos = shallowRef<number[]>([])

function photo(id: number) {
  return apiBase.replace(/\/+$/, '') + path + '/authorities/' + id + '/photo'
}

function hidePhoto(id: number) {
  failedPhotos.value = [...failedPhotos.value, id]
}
</script>

<template>
  <p v-if="pending" class="mt-3 text-sm" role="status">Cargando autoridades…</p>
  <div v-else-if="error" class="mt-3 text-sm" role="alert">
    <p>No se pudieron consultar las autoridades publicadas.</p>
    <button type="button" class="min-h-11 font-semibold text-heading underline" @click="refresh()">Reintentar autoridades</button>
  </div>
  <p v-else-if="!groups.length" class="mt-3 text-sm" role="status">Esta gestión aún no tiene autoridades publicadas.</p>
  <div v-else class="mt-3 grid divide-y divide-border-soft">
    <section v-for="group in groups" :key="group.role" class="min-w-0 py-2 first:pt-0 last:pb-0">
      <h3 class="py-2 text-sm font-semibold">{{ group.label }}</h3>
      <ul class="divide-y divide-border-soft">
        <li v-for="item in group.people" :key="item.id" class="flex min-w-0 items-start gap-3 py-2">
          <img v-if="item.has_photo && !failedPhotos.includes(item.id)" :src="photo(item.id)" alt="" width="48" height="48" loading="lazy" decoding="async" :class="group.role === 'mayor' ? 'size-12' : 'size-9'" class="shrink-0 rounded-sm object-cover" @error="hidePhoto(item.id)">
          <div class="min-w-0">
            <p :class="group.role === 'mayor' ? 'text-base' : 'text-sm'" class="wrap-break-word font-semibold text-heading">{{ item.full_name }}</p>
            <p class="mt-1 text-xs">{{ item.position_title || group.fallback }}</p>
            <p v-if="item.is_current" class="mt-1 text-xs font-medium text-heading">En funciones</p>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
