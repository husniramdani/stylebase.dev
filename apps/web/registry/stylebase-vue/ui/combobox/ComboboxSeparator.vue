<script setup lang="ts">
import { ComboboxSeparator } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { useAttrs } from "vue"

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
</script>

<template>
  <ComboboxSeparator v-bind="attrs" :class="cn('-mx-1 my-1 h-px bg-border', attrs.class as string)" />
</template>
