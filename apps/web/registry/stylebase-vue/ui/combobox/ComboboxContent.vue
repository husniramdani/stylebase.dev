<script setup lang="ts">
import { ComboboxContent } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { computed, inject, useAttrs } from "vue"

import { COMBOBOX } from "./context"
import { content } from "./styles"

// The popup with the list, opened in the top layer and as wide as the field or the chips it opens from

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    side?: "top" | "right" | "bottom" | "left"
    sideOffset?: number
    align?: "start" | "center" | "end"
    alignOffset?: number
    /** What the list lines up with, instead of the input's box or the chips */
    anchor?: HTMLElement | null
  }>(),
  { side: "bottom", sideOffset: 6, align: "start", alignOffset: 0, anchor: undefined }
)

const attrs = useAttrs()
const root = inject(COMBOBOX)!
// Chips anchor the list themselves; a single input lines up with its whole box, chevron included
const anchor = computed(() => props.anchor ?? root.group.value ?? undefined)
const rest = computed(() => {
  const { class: _class, ...other } = attrs
  return other
})
</script>

<template>
  <ComboboxContent
    :side="side"
    :side-offset="sideOffset"
    :align="align"
    :align-offset="alignOffset"
    :anchor="anchor"
    :class="cn(content, attrs.class as string)"
    v-bind="rest"
  >
    <slot />
  </ComboboxContent>
</template>
