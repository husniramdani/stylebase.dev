<script setup lang="ts">
import { ChevronDownIcon, XIcon } from "@lucide/vue"
import { ComboboxClear, ComboboxInput, ComboboxTrigger } from "@ui-sdk/vue/combobox"
import { cn } from "cn"
import { computed, inject, useAttrs, watchEffect } from "vue"

import { clearOnEscape, COMBOBOX, FIELD } from "./context"
import { iconButton } from "./styles"

// The field of a single combobox: the input, an optional × and the ▾ that opens the list.
// class goes on the field; placeholder, aria-label and the rest go on the input.

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** The ▾ button that opens the list */
    showTrigger?: boolean
    /** A × that empties the field and the choice */
    showClear?: boolean
    disabled?: boolean
    /** The text the input shows for the chosen item (default: its label, or the item itself) */
    displayValue?: (value: unknown) => string
  }>(),
  { showTrigger: true, showClear: false, displayValue: undefined }
)

const attrs = useAttrs()
const root = inject(COMBOBOX)!
const field = inject(FIELD, null)
watchEffect(() => (root.display.value = props.displayValue))
const inputAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  return { id: field?.controlId.value, "aria-labelledby": field?.labelId.value, ...rest }
})
</script>

<template>
  <div
    :ref="(el) => (root.group.value = el as HTMLElement | null)"
    role="group"
    data-slot="combobox-input-group"
    :class="
      cn(
        'flex h-8 w-full min-w-0 items-center gap-0.5 rounded-lg bg-surface pr-1 shadow-card transition-[box-shadow,background-color] hover:shadow-card-hover has-focus-visible:shadow-card-focus has-disabled:cursor-not-allowed has-disabled:bg-subtle has-disabled:opacity-55 has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]',
        attrs.class as string
      )
    "
  >
    <ComboboxInput
      :disabled="disabled"
      class="h-full min-w-0 flex-1 bg-transparent pl-2.5 text-[13px] text-ink outline-none placeholder:text-placeholder disabled:cursor-not-allowed pointer-coarse:text-base"
      v-bind="inputAttrs"
      @keydown="clearOnEscape($event, root.controller)"
    />
    <ComboboxClear v-if="showClear" aria-label="Clear" :class="iconButton">
      <XIcon />
    </ComboboxClear>
    <ComboboxTrigger
      v-if="showTrigger"
      :class="cn(iconButton, '[&_svg]:transition-transform data-open:[&_svg]:rotate-180')"
    >
      <ChevronDownIcon />
    </ComboboxTrigger>
  </div>
</template>
