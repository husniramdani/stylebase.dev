<script setup lang="ts">
import { FieldLabel as FieldLabelPrimitive } from "@ui-sdk/vue/field"
import { cn } from "cn"
import { computed, inject, useAttrs } from "vue"

import { FIELD_EXTRA } from "./context"

// A native <label> tied to the field's control: clicking it focuses the control

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
const extra = inject(FIELD_EXTRA, null)

// A double click doesn't select the label's text
function onMousedown(event: MouseEvent) {
  if ((event.target as Element | null)?.closest("button,input,select,textarea"))
    return
  if (!event.defaultPrevented && event.detail > 1) event.preventDefault()
}

const labelAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  return {
    "data-slot": "field-label",
    ...extra?.attrs.value,
    ...rest,
    class: cn(
      "flex items-baseline gap-1.5 font-medium text-main",
      className as string
    ),
  }
})
</script>

<template>
  <FieldLabelPrimitive v-bind="labelAttrs" @mousedown="onMousedown"
    ><slot
  /></FieldLabelPrimitive>
</template>
