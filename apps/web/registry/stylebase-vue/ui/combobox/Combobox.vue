<script setup lang="ts">
/*
 * Combobox – a searchable select, single or multiple with chips, on reka-ui.
 * Give it items and render them in ComboboxList's slot; typing filters them by their text.
 * Bind the choice with v-model (an array with multiple), or leave it unbound and set default-value.
 */
import { ComboboxRoot, useForwardPropsEmits, type ComboboxRootEmits, type ComboboxRootProps } from "reka-ui"
import { computed, provide, toRef } from "vue"

import { ITEMS, NAVIGATION } from "./context"

const props = withDefaults(
  defineProps<
    ComboboxRootProps & {
      /** The list ComboboxList renders: strings, or objects with a label (and a value for the key) */
      items?: readonly unknown[]
      /** Highlights the first match, so Enter picks it */
      autoHighlight?: boolean
    }
  >(),
  { items: undefined, autoHighlight: false, openOnClick: true, resetModelValueOnClear: true }
)
const emits = defineEmits<ComboboxRootEmits>()

provide(ITEMS, toRef(props, "items"))

// Like Base UI, nothing is highlighted until the arrow keys or the pointer pick an item (or the chosen one on open)
let user = false
let timer = 0
function mark() {
  user = true
  window.clearTimeout(timer)
  timer = window.setTimeout(() => (user = false))
}
provide(NAVIGATION, {
  mark,
  take() {
    const was = user
    user = false
    return was
  },
  auto: () => props.autoHighlight,
})
const NAV_KEYS = ["ArrowDown", "ArrowUp", "Home", "End", "PageUp", "PageDown"]
function onKeydown(event: KeyboardEvent) {
  if (NAV_KEYS.includes(event.key)) mark()
}

const forwarded = useForwardPropsEmits(props, emits)
const rootProps = computed(() => {
  const { items: _items, autoHighlight: _auto, ...rest } = forwarded.value as Record<string, unknown>
  return rest
})
</script>

<template>
  <ComboboxRoot v-bind="rootProps" data-slot="combobox" @keydown.capture="onKeydown">
    <slot />
  </ComboboxRoot>
</template>
