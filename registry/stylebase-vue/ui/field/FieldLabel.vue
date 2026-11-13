<script setup lang="ts">
import { cn } from "cn"
import { computed, inject, onBeforeUnmount, useAttrs, useId, watch } from "vue"

import { FIELD, stateAttrs } from "./context"

// A native <label> tied to the field's control: clicking it focuses the control

defineOptions({ inheritAttrs: false })

const props = defineProps<{ id?: string }>()

const attrs = useAttrs()
const field = inject(FIELD, null)
const autoId = useId()
const id = computed(() => props.id ?? autoId)

// The control names the label in aria-labelledby
watch(
  id,
  (value) => {
    if (field) field.labelId.value = value
  },
  { immediate: true }
)
onBeforeUnmount(() => {
  if (field && field.labelId.value === id.value) field.labelId.value = undefined
})

// A double click doesn't select the label's text
function onMousedown(event: MouseEvent) {
  if ((event.target as Element | null)?.closest("button,input,select,textarea")) return
  if (!event.defaultPrevented && event.detail > 1) event.preventDefault()
}

const labelAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  return {
    "data-slot": "field-label",
    id: id.value,
    for: field?.controlId.value,
    ...rest,
    ...(field ? stateAttrs(field.state.value) : {}),
    class: cn("flex items-baseline gap-1.5 font-medium text-ink", className as string),
  }
})
</script>

<template>
  <label v-bind="labelAttrs" @mousedown="onMousedown"><slot /></label>
</template>
