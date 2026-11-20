<script setup lang="ts">
import { ComboboxInput } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { computed, inject, useAttrs } from "vue"

import { clearOnEscape, COMBOBOX } from "./context"


// The input after the chips. Backspace in an empty input takes the last chip out; ← at its start moves to the chips.

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
const root = inject(COMBOBOX)!
const rest = computed(() => {
  const { class: _class, ...other } = attrs
  return other
})
</script>

<template>
  <ComboboxInput
    v-bind="rest"
    data-slot="combobox-chip-input"
    :class="
      cn(
        'h-6 min-w-16 flex-1 bg-transparent px-1.5 text-[13px] outline-none placeholder:text-placeholder pointer-coarse:h-8 pointer-coarse:text-base',
        attrs.class as string
      )
    "
    @keydown="clearOnEscape($event, root.controller)"
  />
</template>
