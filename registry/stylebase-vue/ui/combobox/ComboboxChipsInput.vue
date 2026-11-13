<script setup lang="ts">
import { cn } from "cn"
import { ComboboxInput, injectComboboxRootContext } from "reka-ui"
import { useAttrs } from "vue"

import { clearOnEscape } from "./context"

// The input after the chips. Backspace in an empty input takes the last chip out; ← at its start moves to the chips.

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
const root = injectComboboxRootContext()

function onKeydown(event: KeyboardEvent) {
  if (clearOnEscape(event, root)) return
  const input = event.target as HTMLInputElement
  const value = root.modelValue.value
  if (!Array.isArray(value) || !value.length) return
  if (event.key === "Backspace" && !input.value) {
    event.preventDefault()
    root.modelValue.value = value.slice(0, -1)
  } else if (event.key === "ArrowLeft" && input.selectionStart === 0 && input.selectionEnd === 0) {
    const chips = input.closest('[data-slot="combobox-chips"]')?.querySelectorAll<HTMLElement>('[data-slot="combobox-chip"]')
    if (!chips?.length) return
    event.preventDefault()
    chips[chips.length - 1].focus()
  }
}
</script>

<template>
  <ComboboxInput
    v-bind="attrs"
    data-slot="combobox-chip-input"
    aria-haspopup="listbox"
    autocapitalize="none"
    autocorrect="off"
    spellcheck="false"
    :class="
      cn(
        'h-6 min-w-16 flex-1 bg-transparent px-1.5 text-[13px] outline-none placeholder:text-placeholder pointer-coarse:text-base',
        attrs.class as string
      )
    "
    @keydown="onKeydown"
  />
</template>
