<script setup lang="ts">
import { ComboboxGroupLabel } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { useAttrs } from "vue"

// A group's heading

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
</script>

<template>
  <ComboboxGroupLabel
    v-bind="attrs"
    data-slot="combobox-label"
    :class="cn('px-2 pt-1.5 pb-1 text-xs text-muted', attrs.class as string)"
  >
    <slot />
  </ComboboxGroupLabel>
</template>
