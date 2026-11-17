<script setup lang="ts">
/*
 * Region menu of Region DACH: a pill that morphs open into a listbox.
 * Styled by the <style> block of RegionDach.vue.
 */
import { computed, onMounted, ref, useId, watch } from "vue"
import { Listbox, ListboxItem } from "@ui-sdk/vue/listbox"
import type { ListHighlightDetails } from "@ui-sdk/core/listbox"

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
    // Focusing the list makes UI SDK highlight the chosen region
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

// UI SDK's listbox moves the highlight (arrows, Home, End, typing, the pointer); these keys stay the menu's,
// and run first
function keydown(event: KeyboardEvent, own: unknown) {
  onKeydown(event)
  if (!event.defaultPrevented && typeof own === "function") own(event)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === "Enter" || event.key === " ") {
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

// A key or the pointer shows the fill; the highlight that comes with opening doesn't
function onHighlight(next: unknown, details: ListHighlightDetails) {
  if (next === null || details.index < 0) return
  active.value = details.index
  if (details.event) shown.value = true
}

/** UI SDK's props for a part without its data-* attributes, with its ref next to Stylebase's own */
function bind(attrs: Record<string, any>, own: (el: Element | null) => void) {
  const out: Record<string, any> = {}
  for (const [key, value] of Object.entries(attrs))
    if (key !== "ref" && !key.startsWith("data-")) out[key] = value
  out.ref = (el: Element | null) => {
    own(el)
    if (typeof attrs.ref === "function") attrs.ref(el)
  }
  return out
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
      <Listbox
        :value="value"
        virtual-focus
        activation="manual"
        :loop="false"
        aria-label="Select a region"
        @highlight="onHighlight"
        @pointerleave="shown = false"
      >
        <template #render="{ props: part }">
          <div
            v-bind="{
              ...bind(part, (el) => (panel = (el as HTMLDivElement | null) ?? undefined)),
              onKeydown: (e: KeyboardEvent) => keydown(e, part.onKeydown),
            }"
            :id="`${id}-list`"
            class="ui-rd-panel"
            tabindex="-1"
            :aria-orientation="undefined"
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
            <ListboxItem
              v-for="(o, i) in OPTIONS"
              :key="o.value"
              :value="o.value"
              :label="o.name"
              @click="pick(i)"
            >
              <template #render="{ props: row }">
                <div
                  v-bind="bind(row, (el) => (rows[i] = el as HTMLDivElement | null))"
                  :id="`${id}-${i}`"
                  class="ui-rd-option"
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
              </template>
            </ListboxItem>
          </div>
        </template>
      </Listbox>
    </div>
  </div>
</template>
