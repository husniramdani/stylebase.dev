<script setup lang="ts">
import { injectComboboxRootContext } from "reka-ui"
import { computed } from "vue"

import { labelOf } from "./context"

// The current choice, for chips: <ComboboxValue v-slot="{ value }">. Without a slot it shows the label(s).

defineSlots<{ default?: (props: { value: never }) => unknown }>()

const root = injectComboboxRootContext()
const value = computed(() => root.modelValue.value)
const text = computed(() =>
  Array.isArray(value.value) ? value.value.map(labelOf).join(", ") : labelOf(value.value)
)
</script>

<template>
  <slot :value="value as never">{{ text }}</slot>
</template>
