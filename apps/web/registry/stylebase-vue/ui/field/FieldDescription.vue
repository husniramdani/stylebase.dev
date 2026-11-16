<script setup lang="ts">
import { FieldDescription as FieldDescriptionPrimitive } from "@ui-sdk/vue/field"
import { cn } from "cn"
import { computed, inject, useAttrs } from "vue"

import { FIELD_EXTRA } from "./context"

// A quiet line under the control; screen readers read it with the control (aria-describedby)

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
const extra = inject(FIELD_EXTRA, null)

const descriptionAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  return {
    "data-slot": "field-description",
    ...extra?.attrs.value,
    ...rest,
    class: cn("text-xs text-muted", className as string),
  }
})
</script>

<template>
  <FieldDescriptionPrimitive v-bind="descriptionAttrs"
    ><slot
  /></FieldDescriptionPrimitive>
</template>
