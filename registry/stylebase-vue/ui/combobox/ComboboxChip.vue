<script setup lang="ts">
import { XIcon } from "@lucide/vue"
import { cn } from "cn"
import { injectComboboxRootContext } from "reka-ui"
import { computed, ref, useAttrs, useSlots } from "vue"

import { chip } from "./styles"

// One chosen value in ComboboxChips. Put one per value, in the value's order – its × removes the value at its place.
// From the input, ← moves onto the chips; ← → walk them and Backspace or Delete takes the focused one out.

defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{ showRemove?: boolean }>(), { showRemove: true })

const attrs = useAttrs()
const slots = useSlots()
const root = injectComboboxRootContext()
const el = ref<HTMLElement | null>(null)
const focused = ref(false)

const rest = computed(() => {
  const { class: _class, ...other } = attrs
  return other
})

// "Remove Vite" when the chip's content is plain text
const label = () => {
  const nodes = slots.default?.() ?? []
  return nodes.length === 1 && typeof nodes[0].children === "string" ? nodes[0].children.trim() : ""
}

const siblings = () => [
  ...(el.value?.parentElement?.querySelectorAll<HTMLElement>('[data-slot="combobox-chip"]') ?? []),
]

/** Takes this chip's value out; focus goes to `next`, or the input */
function remove(next?: HTMLElement | null) {
  const index = siblings().indexOf(el.value!)
  const value = root.modelValue.value
  if (index < 0 || !Array.isArray(value)) return
  root.modelValue.value = value.filter((_, i) => i !== index)
  if (next) requestAnimationFrame(() => (next.isConnected ? next : root.inputElement.value)?.focus())
  else root.inputElement.value?.focus()
}

function onKeydown(event: KeyboardEvent) {
  const all = siblings()
  const index = all.indexOf(el.value!)
  if (event.key === "ArrowLeft") {
    event.preventDefault()
    all[Math.max(0, index - 1)]?.focus()
  } else if (event.key === "ArrowRight") {
    event.preventDefault()
    ;(all[index + 1] ?? root.inputElement.value)?.focus()
  } else if (event.key === "Backspace" || event.key === "Delete") {
    event.preventDefault()
    if (!root.disabled.value) remove(all[index + 1] ?? null)
  }
}
</script>

<template>
  <span
    ref="el"
    v-bind="rest"
    data-slot="combobox-chip"
    tabindex="-1"
    :data-highlighted="focused || undefined"
    :class="cn(chip, attrs.class as string)"
    @keydown="onKeydown"
    @focus="focused = true"
    @blur="focused = false"
  >
    <slot />
    <button
      v-if="showRemove"
      type="button"
      tabindex="-1"
      data-slot="combobox-chip-remove"
      :aria-label="label() ? `Remove ${label()}` : 'Remove'"
      :disabled="root.disabled.value"
      class="mr-0.5 grid size-[18px] place-items-center rounded-[4px] text-muted transition-colors hover:bg-[color-mix(in_srgb,var(--sui-ink)_10%,transparent)] hover:text-ink [&_svg]:size-3"
      @pointerdown.prevent
      @click="remove()"
    >
      <XIcon />
    </button>
  </span>
</template>
