<script setup lang="ts">
import { FieldError as FieldErrorPrimitive } from "@ui-sdk/vue/field"
import { cn } from "cn"
import { computed, inject, useAttrs, useSlots } from "vue"

import { FIELD_EXTRA, type ValidityKey } from "./context"

// The error under the control. It shows while the field is invalid – or, with match, for one failed rule
// (match="valueMissing") or always (match). Leave it empty for the browser's message or the one from validate.

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** true always shows it; a ValidityState key shows it only when that rule failed */
    match?: boolean | ValidityKey
  }>(),
  { match: undefined }
)

const attrs = useAttrs()
const slots = useSlots()
const extra = inject(FIELD_EXTRA, null)

// A rule named in match is read from the check the field showed; UI SDK reads it only for checks it showed
const match = computed(() =>
  typeof props.match === "string" && extra?.failed.value
    ? Boolean(extra.failed.value[props.match])
    : props.match
)

const errorAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  return {
    "data-slot": "field-error",
    ...extra?.attrs.value,
    ...rest,
    class: cn("text-xs text-danger", className as string),
  }
})

// validate can return several messages: they show as a list
const lines = (message: string) => message.split("\n").filter(Boolean)
</script>

<template>
  <FieldErrorPrimitive v-bind="errorAttrs" :match="match">
    <template #default="{ state }">
      <slot v-if="slots.default" />
      <ul v-else-if="lines(state.message).length > 1">
        <li v-for="line in lines(state.message)" :key="line">{{ line }}</li>
      </ul>
      <template v-else>{{ state.message }}</template>
    </template>
  </FieldErrorPrimitive>
</template>
