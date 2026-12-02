<script setup lang="ts">
definePageMeta({
  layout: 'observatorio',
  validate: (route) => typeof route.params.id === 'string' && /^[1-9][0-9]*$/.test(route.params.id) && Number.isSafeInteger(Number(route.params.id)),
})
const route = useRoute()
const id = computed(() => Number(route.params.id))
</script>

<template>
  <TerritoryDetail :key="id" level="provinces" :id="id" />
</template>
