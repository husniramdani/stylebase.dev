<script setup lang="ts">
import { ComboboxEmpty } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { useAttrs } from "vue"

// Shown in place of the list while nothing matches what was typed. Its message is announced when it appears.

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
</script>

<template>
  <ComboboxEmpty
    v-bind="attrs"
    :class="cn('hidden w-full justify-center py-2.5 text-center text-[13px] text-muted data-empty:flex', attrs.class as string)"
  >
    <slot />
  </ComboboxEmpty>
</template>
