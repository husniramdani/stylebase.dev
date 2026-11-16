<script setup lang="ts">
import { ComboboxValue } from "@ui-sdk/vue/combobox"

// The current choice, for chips: <ComboboxValue v-slot="{ value }">. Without a slot it shows the label(s).

defineSlots<{ default?: (props: { value: never }) => unknown }>()
</script>

<template>
  <ComboboxValue>
    <template #default="{ state }">
      <slot :value="state.value as never">{{ state.label }}</slot>
    </template>
  </ComboboxValue>
</template>
