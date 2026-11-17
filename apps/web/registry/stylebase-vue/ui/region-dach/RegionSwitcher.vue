<script setup lang="ts">
/*
 * Region menu of Region DACH: a pill that morphs open into a listbox.
 * Styled by the <style> block of RegionDach.vue.
 */
import { computed, onMounted, ref, useId, watch } from "vue"

import { OPTIONS, type Region } from "./regions"

const props = defineProps<{ value: Region }>()
const emit = defineEmits<{ change: [region: Region] }>()

const id = "ui-rd-menu" + useId().replace(/[^a-zA-Z0-9_-]/g, "")
const trigger = ref<HTMLButtonElement>()
const panel = ref<HTMLDivElement>()
const rows: (HTMLDivElement | null)[] = []
const open = ref(false)
const active = ref(0)
const from = ref({ w: 0, h: 0 })
const fill = ref({ y: 0, h: 0, glide: false })
// The fill only shows while the pointer is over a row (or the keyboard moves through the list)
const shown = ref(false)
let wasShown = false
const selected = computed(() =>
  Math.max(
    0,
    OPTIONS.findIndex((o) => o.value === props.value)
  )
)

// The closed menu is a trigger-sized pill in its top-left corner; opening morphs it to the full panel
const measure = () => {
  const t = trigger.value
  if (t) from.value = { w: t.offsetWidth, h: t.offsetHeight }
}
// One fill glides between rows; when it first appears it fades in on the spot
const place = () => {
  const row = rows[active.value]
  if (row)
    fill.value = {
      y: row.offsetTop,
      h: row.offsetHeight,
      glide: wasShown && shown.value,
    }
  wasShown = shown.value
}
onMounted(() => {
  measure()
  place()
})
watch([() => props.value, open], measure, { flush: "post" })
watch([active, open, shown], place, { flush: "post" })

const show = () => {
  active.value = selected.value
  shown.value = false
  open.value = true
}
const close = (refocus: boolean) => {
  open.value = false
  if (refocus) trigger.value?.focus()
}
const pick = (i: number) => {
  emit("change", OPTIONS[i].value)
  close(true)
}

watch(
  open,
  (isOpen, _, onCleanup) => {
    if (!isOpen) return
    panel.value?.focus({ preventScroll: true })
    // Click outside closes
    const away = (event: PointerEvent) => {
      const target = event.target as Node
      if (panel.value?.contains(target) || trigger.value?.contains(target))
        return
      close(false)
    }
    document.addEventListener("pointerdown", away)
    onCleanup(() => document.removeEventListener("pointerdown", away))
  },
  { flush: "post" }
)

function onKeydown(event: KeyboardEvent) {
  const last = OPTIONS.length - 1
  const moves: Record<string, number> = {
    ArrowDown: Math.min(last, active.value + 1),
    ArrowUp: Math.max(0, active.value - 1),
    Home: 0,
    End: last,
  }
  if (event.key in moves) {
    event.preventDefault()
    active.value = moves[event.key]
    shown.value = true
  } else if (event.key === "Enter" || event.key === " ") {
    event.preventDefault()
    pick(active.value)
  } else if (event.key === "Escape") {
    event.preventDefault()
    event.stopPropagation()
    close(true)
  } else if (event.key === "Tab") {
    close(false)
  }
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault()
    show()
  }
}
</script>

<template>
  <div class="ui-rd-switch">
    <button
      ref="trigger"
      type="button"
      class="ui-rd-trigger"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="`${id}-list`"
      :aria-label="`Region: ${OPTIONS[selected].name}`"
      @click="open ? close(false) : show()"
      @keydown="onTriggerKeydown"
    >
      <span>{{ OPTIONS[selected].name }}</span>
      <svg class="ui-rd-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9"
          class="ui-rd-chevron-ink"
          stroke="#737373"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <div
      class="ui-rd-menu"
      :data-open="open"
      :style="{ '--from-w': `${from.w}px`, '--from-h': `${from.h}px` }"
      :inert="!open"
    >
      <div
        :id="`${id}-list`"
        ref="panel"
        class="ui-rd-panel"
        role="listbox"
        tabindex="-1"
        aria-label="Select a region"
        :aria-activedescendant="`${id}-${active}`"
        @keydown="onKeydown"
        @pointerleave="shown = false"
      >
        <span
          class="ui-rd-fill"
          aria-hidden="true"
          :data-glide="fill.glide"
          :style="{
            transform: `translateY(${fill.y}px)`,
            height: `${fill.h}px`,
            opacity: shown ? 1 : 0,
          }"
        />
        <div
          v-for="(o, i) in OPTIONS"
          :id="`${id}-${i}`"
          :key="o.value"
          :ref="(el) => (rows[i] = el as HTMLDivElement | null)"
          role="option"
          :aria-selected="i === selected"
          class="ui-rd-option"
          @pointerenter="
            () => {
              active = i
              shown = true
            }
          "
          @click="pick(i)"
        >
          <span class="ui-rd-option-name">{{ o.name }}</span>
          <span class="ui-rd-check" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              :stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M5 14L8.5 17.5L19 6.5" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
