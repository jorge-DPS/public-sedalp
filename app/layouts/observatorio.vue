<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'

const route = useRoute()
const router = useRouter()
const menuId = useId()
const menuOpen = shallowRef(false)
const menuButton = useTemplateRef<HTMLButtonElement>('menuButton')
const activeHash = shallowRef('')
let focusAfterNavigation = false

const links = [
  { id: 'explorar', label: 'Explorar La Paz', to: { path: '/simred', hash: '#explorar' } },
  { id: 'inversion', label: 'Inversiones', to: { path: '/simred', hash: '#inversion' } },
  { id: 'cartografia', label: 'Capas temáticas', to: '/simred/cartografia' },
  { id: 'metodologia', label: 'Metodología', to: { path: '/simred', hash: '#metodologia' } },
]

const activeLink = computed(() => {
  if (route.path.startsWith('/simred/proyectos/')) return 'inversion'
  if (route.path.startsWith('/simred/cartografia')) return 'cartografia'
  if (route.path === '/simred' && (activeHash.value === '#inversion' || activeHash.value === '#metodologia')) {
    return activeHash.value.slice(1)
  }
  return 'explorar'
})

function closeMenu(returnFocus = false) {
  if (menuOpen.value) {
    menuOpen.value = false
    if (returnFocus) menuButton.value?.focus()
  }
}

function focusContent() {
  const section = route.hash ? document.getElementById(route.hash.slice(1)) : null
  const target = section ?? document.getElementById('contenido')
  target?.focus({ preventScroll: true })
}

function activateMenuLink(event: MouseEvent, to: (typeof links)[number]['to']) {
  if (!menuOpen.value || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  if (router.resolve(to).fullPath === route.fullPath) {
    closeMenu()
    void nextTick(focusContent)
  } else {
    focusAfterNavigation = true
  }
}

onMounted(() => { activeHash.value = route.hash })
watch(() => route.fullPath, async () => {
  const shouldFocus = focusAfterNavigation
  focusAfterNavigation = false
  activeHash.value = route.hash
  closeMenu()
  if (shouldFocus) {
    await nextTick()
    focusContent()
  }
})
</script>

<template>
  <NuxtLayout name="default">
    <div class="bg-white">
      <div class="mx-auto grid max-w-[96rem] min-w-0 px-4 sm:px-6 lg:grid-cols-[11.5rem_minmax(0,1fr)] lg:gap-7 xl:px-8">
        <aside class="min-w-0 border-b border-border-soft py-2.5 lg:border-r lg:border-b-0 lg:py-6 lg:pr-4" aria-label="Menú del observatorio" @keydown.esc="closeMenu(true)">
          <div class="lg:sticky lg:top-24">
            <button
              ref="menuButton"
              type="button"
              class="flex min-h-10 w-full items-center justify-between gap-3 text-left text-sm font-semibold text-heading lg:hidden"
              :aria-expanded="menuOpen"
              :aria-controls="menuId"
              @click="menuOpen = !menuOpen"
            >
              Menú del observatorio
              <ChevronDown class="size-4" :class="{ 'rotate-180': menuOpen }" aria-hidden="true" />
            </button>

            <nav :id="menuId" aria-label="Navegación del observatorio" class="observer-nav mt-2 lg:mt-0 lg:block" :class="menuOpen ? 'block' : 'hidden'">
              <p class="mb-3 hidden text-xs font-semibold text-heading lg:block">Observatorio SIMRED</p>
              <ul class="grid gap-0.5">
                <li v-for="item in links" :key="item.id">
                  <NuxtLink
                    :to="item.to"
                    :aria-current="activeLink === item.id ? 'location' : undefined"
                    class="flex min-h-11 items-center border-l-2 px-3 text-sm leading-5 hover:bg-surface-soft"
                    :class="activeLink === item.id ? 'border-brand-copper-dark bg-surface-soft font-semibold text-heading' : 'border-transparent font-medium text-body'"
                    @click="activateMenuLink($event, item.to)"
                  >
                    <span>{{ item.label }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </nav>
          </div>
        </aside>

        <div class="min-w-0 pb-8 pt-3 sm:pt-4 lg:pt-6">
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
