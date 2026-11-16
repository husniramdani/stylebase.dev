<script setup lang="ts">
import { ComboboxChips } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { useAttrs } from "vue"

import { chips } from "./styles"

// The field of a multiple combobox: the chips and the input. The list opens below it, as wide as it.

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
</script>

<template>
  <ComboboxChips v-bind="attrs" :class="cn(chips, attrs.class as string)">
    <slot />
  </ComboboxChips>
</template>
