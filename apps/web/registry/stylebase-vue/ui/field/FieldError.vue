<script setup lang="ts">
import { cn } from "cn"
import { computed, inject, nextTick, ref, useAttrs, useId, useSlots, watch } from "vue"

import { FIELD, stateAttrs, type ValidityKey } from "./context"

// The error under the control. It shows while the field is invalid – or, with match, for one failed rule
// (match="valueMissing") or always (match). Leave it empty for the browser's message or the one from validate.

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** true always shows it; a ValidityState key shows it only when that rule failed */
    match?: boolean | ValidityKey
    id?: string
  }>(),
  { match: undefined, id: undefined }
)

const attrs = useAttrs()
const slots = useSlots()
const field = inject(FIELD, null)
const autoId = useId()
const id = computed(() => props.id ?? autoId)
const el = ref<HTMLElement | null>(null)

const rendered = computed(() => {
  if (props.match === true) return true
  if (!field || field.state.value.disabled) return false
  if (typeof props.match === "string") return Boolean(field.validity.value.state[props.match])
  return field.validity.value.state.valid === false
})

// One message, or a list when the check returned several. While hiding, the last one stays
const messages = computed(() => {
  const validity = field?.validity.value
  if (!validity) return []
  return validity.errors.length > 1 ? validity.errors : validity.error ? [validity.error] : []
})
const shown = ref(rendered.value ? messages.value : [])
watch([rendered, messages], () => {
  if (rendered.value) shown.value = messages.value
})

// data-starting-style for a frame after it appears, data-ending-style until its exit animation is done
const mounted = ref(rendered.value)
const transition = ref<"starting" | "ending">()
let frame = 0
watch(rendered, (open) => {
  cancelAnimationFrame(frame)
  if (open) {
    mounted.value = true
    transition.value = "starting"
    frame = requestAnimationFrame(() => (transition.value = undefined))
    return
  }
  transition.value = "ending"
  nextTick(async () => {
    await Promise.all(el.value?.getAnimations().map((a) => a.finished.catch(() => {})) ?? [])
    if (!rendered.value) {
      mounted.value = false
      transition.value = undefined
    }
  })
})

watch(
  [rendered, id],
  ([open, value], _, onCleanup) => {
    if (open && field) onCleanup(field.addMessage(value))
  },
  { immediate: true }
)

const errorAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  return {
    "data-slot": "field-error",
    id: id.value,
    ...rest,
    ...(field ? stateAttrs(field.state.value) : {}),
    "data-starting-style": transition.value === "starting" ? "" : undefined,
    "data-ending-style": transition.value === "ending" ? "" : undefined,
    class: cn("text-xs text-danger", className as string),
  }
})
</script>

<template>
  <div v-if="mounted" ref="el" v-bind="errorAttrs">
    <slot v-if="slots.default" />
    <ul v-else-if="shown.length > 1">
      <li v-for="message in shown" :key="message">{{ message }}</li>
    </ul>
    <template v-else>{{ shown[0] }}</template>
  </div>
</template>
