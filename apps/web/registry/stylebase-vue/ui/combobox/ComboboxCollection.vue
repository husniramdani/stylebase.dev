<script setup lang="ts">
import { keyOf } from "./context"

// Renders a group's own items through its slot: <ComboboxCollection :items="group.items" v-slot="{ item }">

defineProps<{ items: readonly unknown[] }>()
defineSlots<{ default?: (props: { item: never; index: number }) => unknown }>()
</script>

<template>
  <template v-for="(item, index) in items" :key="keyOf(item, index)">
    <slot :item="item as never" :index="index" />
  </template>
</template>
