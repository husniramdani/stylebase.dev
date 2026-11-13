<script setup lang="ts">
/**
 * The message itself, crossfading when `version` changes: the old text fades out underneath while the new one fades in,
 * and the block eases to its new height. Its styles are in MessageActions.vue, which loads with it through index.ts.
 */
import { onBeforeUnmount, onMounted, ref, type VNode } from "vue"

import Swap from "./Swap"

defineProps<{ version: string | number }>()
defineSlots<{ default?: () => VNode[] }>()

const inner = ref<HTMLDivElement | null>(null)
const height = ref<number | undefined>(undefined)
let ro: ResizeObserver | undefined
onMounted(() => {
  const el = inner.value
  if (!el || typeof ResizeObserver === "undefined") return
  ro = new ResizeObserver(() => (height.value = el.offsetHeight))
  ro.observe(el)
})
onBeforeUnmount(() => ro?.disconnect())
</script>

<template>
  <div class="ui-mac-text" :style="height === undefined ? undefined : { height: `${height}px` }">
    <div ref="inner" class="ui-mac-text__inner" dir="auto">
      <Swap :id="String(version)" class="ui-mac-text__swap"><slot /></Swap>
    </div>
  </div>
</template>
