<script setup lang="ts">
/*
 * Combobox – a searchable select, single or multiple with chips, on @ui-sdk/vue.
 * UI SDK owns the behaviour (filtering, highlight, keyboard, popup, ARIA, form value); these parts keep
 * Stylebase's names and props, add its styles, and behave as the React version does: opening highlights the
 * chosen item, and Escape on a closed list clears the value.
 * Give it items and render them in ComboboxList's slot; typing filters them by their text.
 * Bind the choice with v-model (an array with multiple), or leave it unbound and set default-value.
 */
import { Combobox, createComboboxController } from "@ui-sdk/vue/combobox"
import { computed, inject, provide, ref } from "vue"

import { COMBOBOX, FIELD, labelOf, toData } from "./context"

const props = withDefaults(
  defineProps<{
    /** The list ComboboxList renders: strings, or objects with a label (and a value for the key) */
    items?: readonly unknown[]
    defaultValue?: unknown
    multiple?: boolean
    /** Highlights the first match, so Enter picks it */
    autoHighlight?: boolean
    disabled?: boolean
    name?: string
    required?: boolean
    /** How object items are compared, e.g. by="value" */
    by?: string | ((a: unknown, b: unknown) => boolean)
    /** Turns filtering off, for example when the server filters */
    ignoreFilter?: boolean
  }>(),
  { items: undefined, defaultValue: undefined, by: undefined, name: undefined }
)
const model = defineModel<unknown>()
const open = defineModel<boolean>("open")
const query = defineModel<string>("searchTerm")

// Inside a Stylebase Field, the combobox takes the field's name and disabled state
const field = inject(FIELD, null)

const display = ref<((item: unknown) => string) | undefined>()
const label = (item: unknown) => (display.value ?? labelOf)(item)
const data = computed(() => props.items && toData(props.items, label))
const equal = computed(() => {
  const by = props.by
  if (typeof by !== "string") return by
  return (a: unknown, b: unknown) => (a as Record<string, unknown>)?.[by] === (b as Record<string, unknown>)?.[by]
})
const controller = createComboboxController()
provide(COMBOBOX, { label, display, group: ref<HTMLElement | null>(null), controller })

// As the reka-ui version did, picking an item closes the list with multiple too
function onValue(next: unknown) {
  model.value = next
  if (props.multiple) controller.close()
}
</script>

<template>
  <Combobox
    v-model:open="open"
    v-model:query="query"
    :value="model as never"
    :default-value="defaultValue as never"
    :multiple="multiple as never"
    :items="data"
    :filter="ignoreFilter ? false : undefined"
    :auto-highlight="autoHighlight"
    :disabled="disabled || field?.state.value.disabled"
    :name="name ?? (field?.control.base({}).name as string | undefined)"
    :required="required"
    :item-to-label="label"
    :is-item-equal-to-value="equal"
    :controller="controller as never"
    highlight-selected
    @update:value="onValue"
  >
    <slot />
  </Combobox>
</template>
