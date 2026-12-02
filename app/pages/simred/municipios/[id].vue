<script setup lang="ts">
import MunicipalityProfile from '~/components/simred/MunicipalityProfile.vue'
import { publicQueryInteger } from '~/utils/investment'

definePageMeta({
  layout: 'observatorio',
  key: 'simred-municipality',
  validate: (route) => !!publicQueryInteger(route.params.id),
})
const route = useRoute()
const id = computed(() => Number(route.params.id))
</script>

<template>
  <MunicipalityProfile :id="id" />
</template>
