<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { activeTopics, soonTopics, type DepartmentTopic } from "~/utils/departmentTopics";

/** Temáticas de un territorio: barra que flota pegada al borde derecho; en pantallas angostas, la franja «Cambiar temática». */
defineProps<{ topic: DepartmentTopic; to: (id: string) => RouteLocationRaw }>();
const open = ref(false);
const toggle = useTemplateRef("toggle");
function close(): void {
  if (!open.value) return;
  open.value = false;
  toggle.value?.focus();
}
</script>

<template>
  <div class="rail" @keydown.esc="close">
    <div class="content-container flex min-h-16 items-center gap-3 lg:hidden">
      <SitdIcon :path="topic.icon" class="size-10 bg-brand-copper text-white" />
      <span class="grow text-lg font-semibold">{{ topic.label }}</span>
      <button ref="toggle" type="button" class="min-h-11 font-semibold text-[#7a6330] underline underline-offset-4" aria-controls="sitd-tematicas" :aria-expanded="open" @click="open = !open">{{ open ? "Cerrar" : "Cambiar temática" }}</button>
    </div>
    <nav id="sitd-tematicas" aria-label="Temáticas" :class="['topics', open ? '' : 'max-lg:hidden']">
      <ul class="active">
        <li v-for="item in activeTopics" :key="item.id">
          <NuxtLink :to="to(item.id)" :aria-current="item.id === topic.id ? 'page' : undefined" :class="['topic', item.id === topic.id ? 'chosen' : '']" @click="open = false">
            <SitdIcon :path="item.icon" :class="['size-[46px]', item.id === topic.id ? 'bg-brand-copper text-white' : 'bg-white text-brand-navy']" />
            <span>{{ item.label }}</span>
          </NuxtLink>
        </li>
      </ul>
      <p id="sitd-proximas" class="soon-title">Próximamente</p>
      <ul aria-labelledby="sitd-proximas" class="soon">
        <li v-for="item in soonTopics" :key="item.id" :title="item.label" aria-disabled="true"><SitdIcon :path="item.icon" class="size-8 bg-[#e6e1d0]" /><span>{{ item.label }}</span></li>
      </ul>
    </nav>
  </div>
</template>

<style scoped>
.topic {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.375rem;
  padding: 0.75rem 0.5rem;
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.2;
  text-align: center;
  transition: background-color 0.15s;
}

.topic:focus-visible {
  outline: 3px solid var(--color-brand-copper);
  outline-offset: -3px;
}

.chosen {
  background: var(--color-brand-navy);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
}

.soon-title {
  color: #5e636b;
  font-size: 12.5px;
  text-align: center;
}

.soon {
  color: #5e636b;
  font-size: 13px;
  line-height: 1.2;
  text-align: center;
}

.soon li {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

@media (max-width: 63.99rem) {
  .rail {
    position: sticky;
    top: calc(var(--sitd-header) + 52px);
    z-index: 20;
    border-bottom: 1px solid #cfccc0;
    background: var(--color-brand-cream);
  }

  .topics {
    position: absolute;
    inset: 100% 0 auto;
    max-height: calc(100dvh - 13rem);
    overflow-y: auto;
    border-bottom: 1px solid #cfccc0;
    background: var(--color-brand-cream);
    padding: 1.25rem var(--page-gutter) 1.75rem;
  }

  .active {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
  }

  .topic {
    border-radius: 0.375rem;
    padding: 1.25rem 0.75rem;
  }

  .topic:not(.chosen) {
    background: #fff;
  }

  .soon-title {
    margin: 1.75rem 0 1rem;
    text-align: left;
    font-weight: 600;
  }

  .soon {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1.25rem 0.5rem;
    font-size: 12px;
  }
}

@media (min-width: 64rem) {
  .topics {
    position: sticky;
    top: calc(var(--sitd-header) + 52px + 20px);
    border-radius: 22px 0 0 22px;
    background: var(--color-brand-cream);
    box-shadow: 0 22px 46px #1d25332e, -3px 3px 12px #1d253324;
    padding: 16px 0 22px;
  }

  .topic:not(.chosen):hover {
    background: #e6e2d1;
  }

  .chosen {
    margin-left: -26px;
    border-radius: 14px 0 0 14px;
    box-shadow: -6px 8px 18px #1d253340;
    padding-left: calc(0.5rem + 13px);
    padding-right: calc(0.5rem + 13px);
  }

  .soon-title {
    margin: 12px 14px 10px;
    border-top: 1px solid #d9d5c6;
    padding-top: 10px;
  }

  .soon {
    display: grid;
    gap: 9px;
    padding: 0 8px;
  }
}

/* Ventana baja: las próximas pasan a filas para que la barra se vea entera. */
@media (min-width: 64rem) and (max-height: 920px) {
  .topics {
    top: calc(var(--sitd-header) + 52px + 12px);
    padding: 10px 0 12px;
  }

  .topic {
    padding-block: 7px;
  }

  .soon-title {
    margin: 8px 12px 6px;
    padding-top: 7px;
  }

  .soon {
    gap: 5px;
    font-size: 11.5px;
    line-height: 1.1;
  }

  .soon li {
    flex-direction: row;
    gap: 0.4rem;
    text-align: left;
  }

  .soon li > :first-child {
    width: 26px;
    height: 26px;
  }
}

@media (min-width: 64rem) and (max-width: 79.99rem) {
  .soon-title {
    margin-inline: 6px;
    font-size: 11.5px;
  }
}

@media (min-width: 64rem) and (max-width: 79.99rem) and (max-height: 920px) {
  .soon {
    padding: 0 4px 0 6px;
    font-size: 11px;
  }

  .soon li {
    gap: 0.25rem;
  }

  .soon li > :first-child {
    width: 22px;
    height: 22px;
  }
}

/* Ventana muy baja: de las próximas quedan los íconos; su nombre sigue para lectores de pantalla y al señalar. */
@media (min-width: 64rem) and (max-height: 620px) {
  .soon {
    grid-template-columns: repeat(2, auto);
    justify-content: center;
    gap: 6px 14px;
  }

  .soon li > :last-child {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .topic {
    transition: none;
  }
}
</style>
