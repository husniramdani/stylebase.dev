<script setup lang="ts">
import { CheckIcon } from "@lucide/vue"
import { cn } from "cn"
import { ComboboxItem, ComboboxItemIndicator, injectComboboxRootContext, type AcceptableValue } from "reka-ui"
import { computed, inject, useAttrs } from "vue"

import { NAVIGATION } from "./context"
import { item } from "./styles"

// One option, with a check while it's chosen. Its text is what typing filters by (or set text-value).

defineOptions({ inheritAttrs: false })

defineProps<{
  value: AcceptableValue
  disabled?: boolean
  /** The text typing filters by, when the slot isn't plain text */
  textValue?: string
}>()

const attrs = useAttrs()
const navigation = inject(NAVIGATION, null)
const root = injectComboboxRootContext()

// With chips, picking an item adds it, then closes the list and empties the input – as in Base UI
function onSelect(event: Event) {
  if (event.defaultPrevented || !root.multiple.value) return
  requestAnimationFrame(() => root.onOpenChange(false))
}
const rest = computed(() => {
  const { class: _class, ...other } = attrs
  return other
})
</script>

<template>
  <ComboboxItem
    :value="value"
    :disabled="disabled"
    :text-value="textValue"
    data-slot="combobox-item"
    :class="cn(item, attrs.class as string)"
    v-bind="rest"
    @pointermove.capture="navigation?.mark()"
    @mousedown.prevent
    @select="onSelect"
  >
    <slot />
    <ComboboxItemIndicator class="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
      <CheckIcon class="pointer-events-none text-ink" />
    </ComboboxItemIndicator>
  </ComboboxItem>
</template>
