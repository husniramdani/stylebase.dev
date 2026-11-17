<script setup lang="ts">
import { cn } from "cn"
import { ComboboxSeparator } from "reka-ui"
import { useAttrs } from "vue"

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
</script>

<template>
  <ComboboxSeparator
    v-bind="attrs"
    data-slot="combobox-separator"
    :class="cn('-mx-1 my-1 h-px bg-border', attrs.class as string)"
  />
</template>
