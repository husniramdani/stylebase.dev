<script setup lang="ts">
/** One button of the bar with its tooltip; data-* attributes go to the button */
import { ref, type VNode } from "vue"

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

const button = ref<HTMLButtonElement | null>(null)
defineExpose({ focus: () => button.value?.focus() })
</script>

<template>
  <span class="ui-mac__item" :data-flash="flash ? '' : undefined">
    <button
      ref="button"
      type="button"
      :class="`ui-mac__btn ui-mac__btn--${name}`"
      :aria-label="label"
      :aria-pressed="pressed"
      :aria-expanded="expanded"
      :aria-controls="controls"
      v-bind="$attrs"
    >
      <slot />
    </button>
    <span class="ui-mac__tip" aria-hidden="true">
      <Swap :id="tip">{{ tip }}</Swap>
    </span>
  </span>
</template>
