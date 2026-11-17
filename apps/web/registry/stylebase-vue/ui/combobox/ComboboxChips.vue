<script setup lang="ts">
import { cn } from "cn"
import { ComboboxAnchor } from "reka-ui"
import { useAttrs } from "vue"

import { chips } from "./styles"

// The field of a multiple combobox: the chips and the input. The list opens below it, as wide as it.

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()

// A click on the empty space puts the caret in the input
function onPointerdown(event: PointerEvent) {
  if (event.target !== event.currentTarget) return
  event.preventDefault()
  ;(event.currentTarget as HTMLElement).querySelector("input")?.focus()
}
</script>

<template>
  <ComboboxAnchor
    v-bind="attrs"
    data-slot="combobox-chips"
    :class="cn(chips, attrs.class as string)"
    @pointerdown="onPointerdown"
  >
    <slot />
  </ComboboxAnchor>
</template>
