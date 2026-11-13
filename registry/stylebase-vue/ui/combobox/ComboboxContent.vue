<script setup lang="ts">
import { cn } from "cn"
import { ComboboxContent, ComboboxPortal, injectListboxRootContext } from "reka-ui"
import { computed, inject, useAttrs, watch } from "vue"

import { NAVIGATION } from "./context"
import { content } from "./styles"

// The popup with the list, as wide as the field or the chips it opens from

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    side?: "top" | "right" | "bottom" | "left"
    sideOffset?: number
    align?: "start" | "center" | "end"
    alignOffset?: number
  }>(),
  { side: "bottom", sideOffset: 6, align: "start", alignOffset: 0 }
)

const attrs = useAttrs()
const listbox = injectListboxRootContext()
const navigation = inject(NAVIGATION, null)

// reka-ui highlights the first item on open and while typing; Base UI only after the arrow keys or the
// pointer, or the chosen item on open. Keep those and clear the rest.
watch(listbox.highlightedElement, (el) => {
  if (!el || !navigation) return
  if (navigation.take() || navigation.auto() || el.dataset.state === "checked") return
  listbox.highlightedElement.value = null
})

const rest = computed(() => {
  const { class: _class, ...other } = attrs
  return other
})
</script>

<template>
  <ComboboxPortal>
    <ComboboxContent
      position="popper"
      :side="side"
      :side-offset="sideOffset"
      :align="align"
      :align-offset="alignOffset"
      data-slot="combobox-content"
      :class="cn(content, attrs.class as string)"
      v-bind="rest"
    >
      <slot />
    </ComboboxContent>
  </ComboboxPortal>
</template>
