<script setup lang="ts">
import { CheckIcon } from "@lucide/vue"
import { ComboboxItem, ComboboxItemIndicator } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { computed, inject, useAttrs } from "vue"

import { COMBOBOX } from "./context"
import { item } from "./styles"

// One option, with a check while it's chosen. Its label is what typing filters by (or set text-value).

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  value: unknown
  disabled?: boolean
  /** The text typing filters by, when it isn't the item's label */
  textValue?: string
}>()

const attrs = useAttrs()
const root = inject(COMBOBOX)!
const rest = computed(() => {
  const { class: _class, ...other } = attrs
  return other
})
</script>

<template>
  <ComboboxItem
    :value="value as never"
    :label="props.textValue ?? root.label(value)"
    :disabled="disabled"
    :class="cn(item, attrs.class as string)"
    v-bind="rest"
  >
    <slot />
    <ComboboxItemIndicator class="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
      <CheckIcon class="pointer-events-none text-main" />
    </ComboboxItemIndicator>
  </ComboboxItem>
</template>
