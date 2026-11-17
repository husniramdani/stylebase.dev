<script setup lang="ts">
/** One button of the bar with its tooltip; data-* attributes go to the button */
import { computed, ref, useAttrs, type VNode } from "vue"
import { Toggle } from "@ui-sdk/vue/toggle"

import Swap from "./Swap"

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    /** Names the button's class: ui-mac__btn--<name> */
    name: string
    tip: string
    label: string
    pressed?: boolean
    flash?: boolean
    expanded?: boolean
    controls?: string
  }>(),
  { pressed: undefined, expanded: undefined, controls: undefined }
)

defineSlots<{ default?: () => VNode[] }>()

const attrs = useAttrs()
// A pressed button runs on UI SDK's toggle: a press goes to the action, which decides what it means
const rest = computed(() => Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== "onClick")))
const press = () => (attrs.onClick as (() => void) | undefined)?.()
/** UI SDK's props for a part without its data-* attributes, which Stylebase doesn't use */
const bare = (part: Record<string, any>) =>
  Object.fromEntries(Object.entries(part).filter(([key]) => !key.startsWith("data-")))

const button = ref<HTMLButtonElement | null>(null)
const setButton = (own: unknown) => (el: unknown) => {
  button.value = el as HTMLButtonElement | null
  if (typeof own === "function") own(el)
}
defineExpose({ focus: () => button.value?.focus() })
</script>

<template>
  <span class="ui-mac__item" :data-flash="flash ? '' : undefined">
    <button
      v-if="pressed === undefined"
      ref="button"
      type="button"
      :class="`ui-mac__btn ui-mac__btn--${name}`"
      :aria-label="label"
      :aria-expanded="expanded"
      :aria-controls="controls"
      v-bind="$attrs"
    >
      <slot />
    </button>
    <Toggle v-else :pressed="pressed" @pressed-change="press">
      <template #render="{ props: part }">
        <button
          v-bind="{ ...bare(part), ...rest }"
          :ref="setButton(part.ref)"
          type="button"
          :class="`ui-mac__btn ui-mac__btn--${name}`"
          :aria-label="label"
          :aria-expanded="expanded"
          :aria-controls="controls"
        >
          <slot />
        </button>
      </template>
    </Toggle>
    <span class="ui-mac__tip" aria-hidden="true">
      <Swap :id="tip">{{ tip }}</Swap>
    </span>
  </span>
</template>
