<script setup lang="ts">
/** Arguments or result: a label with a copy button and the highlighted block, capped with "Show all" when long */
import { computed, onBeforeUnmount, onMounted, ref, watch, watchEffect } from "vue"

import { copyText, highlight, toText } from "./lib"

const props = defineProps<{ label: string; value: unknown; cap: number }>()

const OPEN_MAX = 640

const shown = computed(() => toText(props.value))
const tokens = computed(() => (shown.value.json ? highlight(shown.value.text) : null))
const pre = ref<HTMLPreElement | null>(null)
const full = ref(false)
const height = ref(0)

// Natural height of the block – decides whether it needs the cap and how far "Show all" opens
let ro: ResizeObserver | undefined
function observe() {
  ro?.disconnect()
  const el = pre.value
  const inner = el?.firstElementChild
  if (!el || !inner) return
  const measure = () => (height.value = el.scrollHeight)
  measure()
  ro = new ResizeObserver(measure)
  ro.observe(inner)
}
onMounted(observe)
watch(() => shown.value.text, observe, { flush: "post" })
onBeforeUnmount(() => ro?.disconnect())

const capped = computed(() => height.value > props.cap + 24)
// Open, a very long block stops at a few screens and scrolls inside – no 200,000px card
const style = computed(() =>
  capped.value
    ? { maxHeight: `${full.value ? Math.min(height.value, OPEN_MAX) : props.cap}px` }
    : undefined
)

const copied = ref(false)
watchEffect((onCleanup) => {
  if (!copied.value) return
  const t = window.setTimeout(() => (copied.value = false), 1400)
  onCleanup(() => window.clearTimeout(t))
})
const copyLabel = computed(() => (copied.value ? "Copied" : `Copy ${props.label.toLowerCase()}`))
function copy() {
  copyText(shown.value.text).then((ok) => {
    if (ok) copied.value = true
  })
}
</script>

<template>
  <div class="ui-tclc__section">
    <div class="ui-tclc__section-head">
      <span class="ui-tclc__label">{{ label }}</span>
      <button
        type="button"
        class="ui-tclc__copy"
        :data-copied="copied || undefined"
        :aria-label="copyLabel"
        :title="copyLabel"
        @click="copy"
      >
        <svg class="ui-tclc__copy-icon" viewBox="0 0 16 16" aria-hidden="true">
          <rect x="5.5" y="5.5" width="8.5" height="8.5" rx="2" />
          <path d="M10.5 3.75v-.25A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h.25" />
        </svg>
        <svg class="ui-tclc__copy-done" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 8.4 6.6 11.3 12.5 4.9" pathLength="1" />
        </svg>
      </button>
    </div>
    <pre
      ref="pre"
      class="ui-tclc__code"
      :data-capped="(capped && !full) || undefined"
      :data-scroll="(capped && full && height > OPEN_MAX) || undefined"
      :style="style"
    ><code><template v-if="tokens"><template v-for="(t, i) in tokens" :key="i"><template v-if="typeof t === 'string'">{{ t }}</template><span v-else :class="t.cls">{{ t.text }}</span></template></template><template v-else>{{ shown.text }}</template></code></pre>
    <button
      v-if="capped"
      type="button"
      class="ui-tclc__more"
      :aria-expanded="full"
      @click="full = !full"
    >{{ full ? "Show less" : "Show all" }}</button>
  </div>
</template>
