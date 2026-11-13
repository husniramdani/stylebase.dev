<script setup lang="ts">
import { ChevronDownIcon, XIcon } from "@lucide/vue"
import { cn } from "cn"
import { ComboboxAnchor, ComboboxCancel, ComboboxInput, ComboboxTrigger, injectComboboxRootContext } from "reka-ui"
import { computed, useAttrs } from "vue"

import { clearOnEscape, labelOf } from "./context"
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
  { showTrigger: true, showClear: false, displayValue: labelOf }
)

const attrs = useAttrs()
const root = injectComboboxRootContext()
// The × shows while something is chosen
const hasValue = computed(() => {
  const value = root.modelValue.value
  return Array.isArray(value) ? value.length > 0 : value != null
})
const inputAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  return rest
})
</script>

<template>
  <ComboboxAnchor
    data-slot="combobox-input-group"
    :class="
      cn(
        'flex h-8 w-full min-w-0 items-center gap-0.5 rounded-lg bg-surface pr-1 shadow-card transition-[box-shadow,background-color] hover:shadow-card-hover has-focus-visible:shadow-card-focus has-disabled:cursor-not-allowed has-disabled:bg-subtle has-disabled:opacity-55 has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]',
        attrs.class as string
      )
    "
  >
    <ComboboxInput
      data-slot="combobox-input"
      aria-haspopup="listbox"
      autocapitalize="none"
      autocorrect="off"
      spellcheck="false"
      :disabled="disabled"
      :display-value="props.displayValue"
      class="h-full min-w-0 flex-1 bg-transparent pl-2.5 text-[13px] text-ink outline-none placeholder:text-placeholder disabled:cursor-not-allowed pointer-coarse:text-base"
      v-bind="inputAttrs"
      @keydown="clearOnEscape($event, root)"
    />
    <ComboboxCancel
      v-if="showClear && hasValue"
      data-slot="combobox-clear"
      aria-label="Clear"
      :disabled="disabled"
      :class="iconButton"
    >
      <XIcon />
    </ComboboxCancel>
    <ComboboxTrigger
      v-if="showTrigger"
      data-slot="combobox-trigger"
      :disabled="disabled"
      :class="cn(iconButton, '[&_svg]:transition-transform data-[state=open]:[&_svg]:rotate-180')"
    >
      <ChevronDownIcon />
    </ComboboxTrigger>
  </ComboboxAnchor>
</template>
