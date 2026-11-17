<script setup lang="ts">
import { cn } from "cn"
import { computed, inject, useAttrs, useId, watch } from "vue"

import { FIELD, stateAttrs } from "./context"

// A quiet line under the control; screen readers read it with the control (aria-describedby)

defineOptions({ inheritAttrs: false })

const props = defineProps<{ id?: string }>()

const attrs = useAttrs()
const field = inject(FIELD, null)
const autoId = useId()
const id = computed(() => props.id ?? autoId)

watch(
  id,
  (value, _, onCleanup) => {
    if (field) onCleanup(field.addMessage(value))
  },
  { immediate: true }
)

const descriptionAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  return {
    "data-slot": "field-description",
    id: id.value,
    ...rest,
    ...(field ? stateAttrs(field.state.value) : {}),
    class: cn("text-xs text-muted", className as string),
  }
})
</script>

<template>
  <p v-bind="descriptionAttrs"><slot /></p>
</template>
