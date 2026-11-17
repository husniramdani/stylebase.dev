<script setup lang="ts">
import { cn } from "cn"
import { ComboboxEmpty } from "reka-ui"
import { useAttrs } from "vue"

// Shown in place of the list while nothing matches what was typed

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
</script>

<template>
  <ComboboxEmpty
    v-bind="attrs"
    data-slot="combobox-empty"
    :class="cn('flex w-full justify-center py-2.5 text-center text-[13px] text-muted', attrs.class as string)"
  >
    <slot />
  </ComboboxEmpty>
</template>
