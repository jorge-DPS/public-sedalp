<script setup lang="ts">
import { BookOpen, ChartNoAxesCombined, ChevronDown, Layers3, Map, MapPin, PanelsTopLeft, Waypoints } from '@lucide/vue'

const route = useRoute()
const menuId = useId()
const menuOpen = shallowRef(false)
const menuButton = useTemplateRef<HTMLButtonElement>('menuButton')
const activeHash = shallowRef('')

const links = [
  { id: 'resumen', label: 'Resumen departamental', to: '/simred', icon: PanelsTopLeft },
  { id: 'regiones', label: 'Regiones', to: { path: '/simred', query: { vista: 'regiones' } }, icon: Waypoints },
  { id: 'provincias', label: 'Provincias', to: { path: '/simred', query: { vista: 'provincias' } }, icon: Map },
  { id: 'municipios', label: 'Municipios', to: { path: '/simred', query: { vista: 'municipios' } }, icon: MapPin },
  { id: 'inversion', label: 'Inversiones', to: { path: '/simred', hash: '#inversion' }, icon: ChartNoAxesCombined },
  { id: 'cartografia', label: 'Capas temáticas', to: '/simred/cartografia', icon: Layers3 },
  { id: 'metodologia', label: 'Metodología', to: { path: '/simred', hash: '#metodologia' }, icon: BookOpen },
]

const activeLink = computed(() => {
  if (route.path.startsWith('/simred/proyectos/')) return 'inversion'
  if (route.path.startsWith('/simred/cartografia')) return 'cartografia'
  for (const level of ['regiones', 'provincias', 'municipios']) {
    if (route.path.startsWith('/simred/' + level + '/')) return level
  }
  if (activeHash.value === '#inversion' || activeHash.value === '#metodologia') return activeHash.value.slice(1)
  return ['regiones', 'provincias', 'municipios'].some((level) => level === route.query.vista) ? route.query.vista : 'resumen'
})

function closeMenu(returnFocus = false) {
  if (menuOpen.value) {
    menuOpen.value = false
    if (returnFocus) menuButton.value?.focus()
  }
}

onMounted(() => { activeHash.value = route.hash })
watch(() => route.fullPath, () => {
  activeHash.value = route.hash
  closeMenu()
})
</script>

<template>
  <NuxtLayout name="default">
    <div class="bg-surface-soft">
      <div class="mx-auto grid max-w-[96rem] min-w-0 px-4 sm:px-6 lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:gap-6 xl:px-8">
        <aside class="min-w-0 border-b border-border-soft py-2.5 lg:border-r lg:border-b-0 lg:py-6 lg:pr-4" aria-label="Menú del observatorio" @keydown.esc="closeMenu(true)">
          <div class="lg:sticky lg:top-24">
            <button
              ref="menuButton"
              type="button"
              class="flex min-h-11 w-full items-center justify-between rounded-md border border-border-soft bg-white px-3 text-sm font-semibold text-heading lg:hidden"
              :aria-expanded="menuOpen"
              :aria-controls="menuId"
              @click="menuOpen = !menuOpen"
            >
              Menú del observatorio
              <ChevronDown class="size-4" :class="{ 'rotate-180': menuOpen }" aria-hidden="true" />
            </button>

            <nav :id="menuId" aria-label="Navegación del observatorio" class="observer-nav mt-2 lg:mt-0 lg:block" :class="menuOpen ? 'block' : 'hidden'">
              <p class="mb-2 hidden px-2.5 text-xs font-bold text-heading lg:block">Observatorio SIMRED</p>
              <ul class="grid gap-0.5">
                <li v-for="item in links" :key="item.id">
                  <NuxtLink
                    :to="item.to"
                    :aria-current="activeLink === item.id ? 'location' : undefined"
                    class="flex min-h-11 items-center gap-2.5 rounded-md border-l-2 px-2.5 text-[0.8rem] leading-5 transition-colors hover:bg-white"
                    :class="activeLink === item.id ? 'border-brand-copper bg-white font-semibold text-heading' : 'border-transparent font-medium text-body'"
                    @click="closeMenu()"
                  >
                    <component :is="item.icon" class="size-4 shrink-0" aria-hidden="true" />
                    <span>{{ item.label }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </nav>
          </div>
        </aside>

        <div class="min-w-0 py-4 sm:py-5 lg:py-6">
          <slot />
        </div>
      </div>
    </div>
  </NuxtLayout>
</template>

<style scoped>
@media (scripting: none) {
  .observer-nav { display: block; }
}
</style>
