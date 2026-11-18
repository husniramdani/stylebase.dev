<script lang="ts">
import type { Component } from "vue"

export type SegmentOption<T extends string = string> = {
  value: T
  label?: string
  /** An icon component, e.g. from @lucide/vue or a small inline-SVG component */
  icon?: Component
  /** A small gray number after the label, e.g. unread items */
  count?: number | string
  /** A small tinted tag after the label, e.g. "Save 20%" */
  badge?: string
  disabled?: boolean
  /** Accessible name – needed when the option only shows an icon */
  ariaLabel?: string
  /** With kind="tabs": the id of the panel this tab shows */
  controls?: string
}
</script>

<script setup lang="ts" generic="T extends string = string">
/*
 * Segmented Control (Clean) – switch between two to six options, in a single self-contained component.
 * Clean style: "buttons" (the default): separate quiet chips with a hairline, the active one filled light gray;
 * "tray": a compact light-gray track with a white raised pill; "underline": text tabs with a sliding line.
 * The indicator slides to the picked option, short and crisp – its leading edge runs a touch ahead.
 * Labels keep one weight, so nothing shifts; when a label or count changes the control morphs to its new size.
 * Arrow keys, Home and End move and select; press the pill and drag it across the options to pick as you go.
 * If it doesn't fit (phones), it scrolls sideways with soft edges and keeps the active option in view.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type FunctionalComponent,
} from "vue"
import {
  SegmentedControl as SdkSegmentedControl,
  SegmentedControlItem,
} from "@ui-sdk/vue/segmented-control"
import { Tabs, TabsList, TabsTab } from "@ui-sdk/vue/tabs"

const props = withDefaults(
  defineProps<{
    options: SegmentOption<T>[]
    /** The picked value – bind it with v-model */
    modelValue?: T
    /** Starting value when unbound – defaults to the first enabled option */
    defaultValue?: T
    size?: "sm" | "md" | "lg"
    /** "buttons" = separate chips, the active one filled; "tray" = light track with a raised pill; "underline" = text tabs with a sliding line */
    variant?: "buttons" | "tray" | "underline"
    /** Fill the container with equal segments */
    fullWidth?: boolean
    /** "radio" (a radiogroup, the default) or "tabs" (a tablist that switches panels) */
    kind?: "radio" | "tabs"
    disabled?: boolean
    ariaLabel?: string
    ariaLabelledby?: string
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    size: "md",
    variant: "buttons",
    kind: "radio",
    ariaLabel: undefined,
    ariaLabelledby: undefined,
  }
)

const emit = defineEmits<{
  "update:modelValue": [value: T]
  change: [value: T]
}>()

// Gaps and repeated values are dropped – one value, one option
const options = computed(() => {
  const seen = new Set<string>()
  return (Array.isArray(props.options) ? props.options : []).filter(
    (o): o is SegmentOption<T> => {
      if (!o || o.value == null || seen.has(String(o.value))) return false
      seen.add(String(o.value))
      return true
    }
  )
})
// Unknown sizes and variants fall back to the defaults
const size = computed(() =>
  props.size === "sm" || props.size === "lg" ? props.size : "md"
)
const variant = computed(() =>
  props.variant === "tray" || props.variant === "underline"
    ? props.variant
    : "buttons"
)
const inner = ref<T | undefined>(
  props.defaultValue ?? options.value.find((o) => !o.disabled)?.value
)
const current = computed(() =>
  props.modelValue !== undefined ? props.modelValue : inner.value
)

const root = ref<HTMLDivElement | null>(null)
const scroller = ref<HTMLDivElement | null>(null)
const track = ref<HTMLDivElement | null>(null)
const pill = ref<HTMLSpanElement | null>(null)
// Latest value without waiting for a render – dragging picks several options in one frame
let latest = current.value
watch(current, (v) => (latest = v), { flush: "sync" })
let gliding = false
let glideTimer = 0
let placed: T | undefined
let press: {
  id: number
  touch: boolean
  drag: boolean
  x: number
  moved: boolean
} | null = null

const buttons = () =>
  Array.from(
    track.value?.querySelectorAll<HTMLElement>(":scope > .ui-segc__opt") ?? []
  )
const activeIndex = computed(() =>
  options.value.findIndex((o) => o.value === current.value)
)

function select(v: T) {
  const opt = options.value.find((o) => o.value === v)
  if (!opt || opt.disabled || props.disabled || v === latest) return
  latest = v
  if (props.modelValue === undefined) inner.value = v
  emit("update:modelValue", v)
  emit("change", v)
}

/** Buttons get the width of their content, so a changed label or count makes them – and the control – glide to the new size */
function measure() {
  const els = buttons()
  if (!els.length || !track.value) return
  const cs = getComputedStyle(els[0])
  const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)
  const widths = els.map(
    (b) => (b.firstElementChild as HTMLElement).offsetWidth + pad
  )
  if (props.fullWidth) {
    track.value.style.setProperty("--ui-segc-min", `${Math.max(...widths)}px`)
    els.forEach((b) => (b.style.width = ""))
  } else els.forEach((b, i) => (b.style.width = `${widths[i]}px`))
}

/** Moves the pill (or line) under the active option. Without `animate` it follows at once – unless a glide is still running */
function place(animate: boolean) {
  const t = track.value
  const p = pill.value
  if (!t || !p) return
  const btn = t.querySelector<HTMLElement>(
    ":scope > .ui-segc__opt[data-active]"
  )
  if (!btn || !btn.offsetWidth) {
    p.style.opacity = "0"
    return
  }
  let x = btn.offsetLeft
  let w = btn.offsetWidth
  // The line sits under the text only, not under the whole button
  if (variant.value === "underline") {
    const content = btn.firstElementChild as HTMLElement
    x += content.offsetLeft
    w = content.offsetWidth
  }
  const instant = !p.dataset.ready || (!animate && !gliding)
  const prev = parseFloat(p.style.left) || 0
  // The edge facing the target leads, the other one trails – the stretch
  if (!instant && x !== prev) p.dataset.dir = x > prev ? "right" : "left"
  if (instant) p.style.transition = "none"
  p.style.opacity = "1"
  p.style.left = `${x}px`
  p.style.right = `${t.clientWidth - x - w}px`
  if (instant) {
    p.dataset.ready = "1"
    void p.offsetWidth
    p.style.transition = ""
  }
}

/** Soft edges only on the sides that can scroll */
function fades() {
  const s = scroller.value
  if (!s) return
  const max = s.scrollWidth - s.clientWidth
  root.value?.toggleAttribute("data-overflow", max > 1)
  s.style.setProperty("--ui-segc-fade-l", s.scrollLeft > 1 ? "24px" : "0px")
  s.style.setProperty(
    "--ui-segc-fade-r",
    s.scrollLeft < max - 1 ? "24px" : "0px"
  )
}

/** Keeps the active option in view when the control scrolls */
function reveal(smooth: boolean) {
  const s = scroller.value
  const t = track.value
  const btn = t?.querySelector<HTMLElement>(
    ":scope > .ui-segc__opt[data-active]"
  )
  if (!s || !t || !btn || s.scrollWidth <= s.clientWidth + 1) return
  const left =
    t.offsetLeft + btn.offsetLeft - (s.clientWidth - btn.offsetWidth) / 2
  s.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" })
}

// Sizes: measured on mount and whenever a label, the container or the font changes
let stopSizes = () => {}
function watchSizes() {
  stopSizes()
  const t = track.value
  const s = scroller.value
  if (!t || !s) return
  const sync = () => {
    measure()
    place(false)
    fades()
  }
  sync()
  // Width transitions only after the first measure, so nothing grows in on load
  const ready = requestAnimationFrame(() =>
    root.value?.setAttribute("data-ready", "")
  )
  // One frame later, so setting widths inside the observer never loops
  let frame = 0
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(sync)
  })
  ro.observe(s)
  ro.observe(t)
  t.querySelectorAll(".ui-segc__opt, .ui-segc__content").forEach((el) =>
    ro.observe(el)
  )
  stopSizes = () => {
    ro.disconnect()
    cancelAnimationFrame(frame)
    cancelAnimationFrame(ready)
  }
}

// A new value: the pill glides there, focus follows if it was inside, and a scrolling control brings it into view
function onValue() {
  if (placed === current.value) return
  const first = placed === undefined
  placed = current.value
  if (!first) {
    gliding = true
    clearTimeout(glideTimer)
    glideTimer = window.setTimeout(() => (gliding = false), 240)
  }
  place(!first)
  reveal(!first)
  const t = track.value
  if (!first && t && t.contains(document.activeElement))
    buttons()[activeIndex.value]?.focus({ preventScroll: true })
}

onMounted(() => {
  watchSizes()
  onValue()
})
// Swapped options (the same count, other values) are new elements, so they are observed again too
watch(
  [() => options.value.map((o) => String(o.value)).join("\n"), () => props.fullWidth, variant, size],
  watchSizes,
  { flush: "post" }
)
watch(current, onValue, { flush: "post" })
onBeforeUnmount(() => {
  stopSizes()
  clearTimeout(glideTimer)
})

/* ---------- Keyboard ---------- */

// UI SDK moves and checks with the arrow keys (and, as tabs, Home and End). A radio group has no Home or End, so they stay here
function onKeydown(e: KeyboardEvent, own: unknown) {
  if (typeof own === "function") own(e)
  if (props.kind === "tabs" || (e.key !== "Home" && e.key !== "End")) return
  const enabled = options.value.filter((o) => !o.disabled)
  if (!enabled.length || props.disabled) return
  const target = e.key === "Home" ? enabled[0] : enabled[enabled.length - 1]
  e.preventDefault()
  select(target.value)
  buttons()[options.value.indexOf(target)]?.focus()
}

// UI SDK's radio group (or tabs) holds the value; a radio group has no root around the scroller, so this stands in
const isTabs = computed(() => props.kind === "tabs")
const Plain: FunctionalComponent<{ row?: Record<string, unknown> }> = (
  p,
  { slots }
) => slots.render?.({ props: p.row ?? {} })
const change = (v: string | null) => {
  if (v != null) select(v as T)
}
const setRef =
  (target: "scroller" | "track", own: unknown) => (el: unknown) => {
    if (target === "scroller") scroller.value = el as HTMLDivElement | null
    else track.value = el as HTMLDivElement | null
    if (typeof own === "function") own(el)
  }

/* ---------- Pointer: press feedback and dragging across options ---------- */

/** The option under (or nearest to) a horizontal pointer position */
function optionAt(clientX: number) {
  let best = -1
  let dist = Infinity
  buttons().forEach((b, i) => {
    const r = b.getBoundingClientRect()
    const d =
      clientX < r.left ? r.left - clientX : clientX > r.right ? clientX - r.right : 0
    if (d < dist) {
      dist = d
      best = i
    }
  })
  return options.value[best]
}

function endPress() {
  press = null
  root.value?.removeAttribute("data-pressed")
}

function onPointerdown(e: PointerEvent) {
  if (props.disabled || e.button !== 0) return
  const opt = optionAt(e.clientX)
  if (!opt || opt.disabled) return
  const touch = e.pointerType === "touch"
  // Touch: picks on lift (so swiping to scroll doesn't pick), but the pill itself can be dragged right away
  const drag = !touch || opt.value === latest
  press = { id: e.pointerId, touch, drag, x: e.clientX, moved: false }
  if (drag) root.value?.setAttribute("data-pressed", "")
  if (!touch) {
    select(opt.value)
    try {
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    } catch {
      /* capture is a nicety */
    }
  }
}

function onPointermove(e: PointerEvent) {
  const p = press
  if (!p || p.id !== e.pointerId) return
  if (!p.moved && Math.abs(e.clientX - p.x) < (p.touch ? 8 : 3)) return
  p.moved = true
  if (!p.drag) return
  const opt = optionAt(e.clientX)
  if (opt && !opt.disabled) select(opt.value)
}

function onPointerup(e: PointerEvent) {
  const p = press
  if (!p || p.id !== e.pointerId) return
  if (p.touch && !p.moved) {
    const opt = optionAt(e.clientX)
    if (opt) select(opt.value)
  }
  endPress()
}

/** 1284 → "1,284"; NaN and Infinity show nothing */
const countText = (c: number | string | undefined) =>
  typeof c === "number"
    ? Number.isFinite(c)
      ? c.toLocaleString("en-US")
      : null
    : c

// Without a label or icon the value names the option
const labelOf = (o: SegmentOption<T>) =>
  o.label ?? (o.icon ? null : String(o.value))

const hideBroken = (e: Event) => {
  ;(e.target as HTMLElement).style.visibility = "hidden"
}
</script>

<template>
  <div
    ref="root"
    class="ui-segc"
    :data-size="size"
    :data-variant="variant"
    :data-full="fullWidth || undefined"
    :data-disabled="disabled || undefined"
  >
    <component
      :is="isTabs ? Tabs : Plain"
      v-bind="isTabs ? { value: current ?? null, onValueChange: change } : {}"
    >
      <template #render="{ props: outer }">
        <div
          v-bind="outer"
          :ref="setRef('scroller', outer.ref)"
          class="ui-segc__scroller"
          :data-orientation="undefined"
          :data-activation-direction="undefined"
          @scroll="fades"
        >
          <component
            :is="isTabs ? TabsList : SdkSegmentedControl"
            v-bind="isTabs ? {} : { value: current ?? null, onValueChange: change, disabled }"
          >
            <template #render="{ props: part }">
              <div
                v-bind="{ ...part, onKeydown: (e: KeyboardEvent) => onKeydown(e, part.onKeydown) }"
                :ref="setRef('track', part.ref)"
                class="ui-segc__track"
                :aria-label="ariaLabel"
                :aria-labelledby="ariaLabelledby"
                :aria-disabled="disabled || undefined"
                :aria-orientation="isTabs ? 'horizontal' : undefined"
                @pointerdown="onPointerdown"
                @pointermove="onPointermove"
                @pointerup="onPointerup"
                @pointercancel="endPress"
                @lostpointercapture="endPress"
              >
                <span ref="pill" class="ui-segc__pill" aria-hidden="true" />
                <!-- A disabled tab stays out of UI SDK's tabs, so the arrow keys skip it as before -->
                <component
                  :is="!isTabs ? SegmentedControlItem : o.disabled || disabled ? Plain : TabsTab"
                  v-for="(o, i) in options"
                  :key="String(o.value)"
                  :value="String(o.value)"
                  :disabled="isTabs ? undefined : o.disabled || disabled"
                  :row="isTabs && (o.disabled || disabled) ? { role: 'tab', 'aria-selected': i === activeIndex, tabindex: -1 } : undefined"
                >
                  <template #render="{ props: row }">
                    <button
                      v-bind="row"
                      type="button"
                      class="ui-segc__opt"
                      :aria-controls="isTabs ? o.controls : undefined"
                      :aria-label="o.ariaLabel"
                      :data-active="i === activeIndex || undefined"
                      :disabled="o.disabled || disabled"
                    >
                      <span class="ui-segc__content">
                        <span v-if="o.icon" class="ui-segc__icon" @error.capture="hideBroken"><component :is="o.icon" /></span>
                        <!-- One weight for both states – only the color changes, so nothing shifts -->
                        <span v-if="labelOf(o) != null" class="ui-segc__label" dir="auto">{{ labelOf(o) }}</span>
                        <span v-if="countText(o.count) != null && countText(o.count) !== ''" :key="String(countText(o.count))" class="ui-segc__count">{{ countText(o.count) }}</span>
                        <span v-if="o.badge != null" class="ui-segc__badge">{{ o.badge }}</span>
                      </span>
                    </button>
                  </template>
                </component>
              </div>
            </template>
          </component>
        </div>
      </template>
    </component>
  </div>
</template>

<style>
/* Animatable custom properties: the equal segment width and the soft edges glide too */
@property --ui-segc-min { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --ui-segc-fade-l { syntax: "<length>"; inherits: false; initial-value: 0px; }
@property --ui-segc-fade-r { syntax: "<length>"; inherits: false; initial-value: 0px; }

.ui-segc {
  --ui-segc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-segc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-segc-hover-text: rgba(0, 0, 0, 0.75);
  --ui-segc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-segc-wash: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-segc-fill: rgba(0, 0, 0, 0.06);
  --ui-segc-track: var(--sb-subtle, rgba(0, 0, 0, 0.04));
  --ui-segc-card: var(--sb-surface, #fefefe);
  --ui-segc-card-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-segc-accent: rgba(0, 96, 226, 0.765);
  --ui-segc-accent-soft: rgba(0, 96, 226, 0.08);
  --ui-segc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-segc-ease: cubic-bezier(0.25, 0.9, 0.3, 1);
  /* Size: md – 28px chips, 4px 10px */
  --ui-segc-h: 28px;
  --ui-segc-px: 10px;
  --ui-segc-fs: 13px;
  --ui-segc-lh: 20px;
  --ui-segc-icon: 16px;
  --ui-segc-gap: 8px;
  --ui-segc-pad: 2px;
  --ui-segc-ring: 4px;
  box-sizing: border-box;
  display: inline-flex;
  max-width: 100%;
  min-width: 0;
  vertical-align: middle;
  border-radius: calc(var(--sb-radius, 7px) + 1px);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: var(--ui-segc-fs);
  font-weight: 500;
  line-height: var(--ui-segc-lh);
  color: var(--ui-segc-text);
  -webkit-font-smoothing: antialiased;
}
.ui-segc[data-size="sm"] { --ui-segc-h: 24px; --ui-segc-px: 8px; --ui-segc-fs: 12px; --ui-segc-lh: 16px; --ui-segc-icon: 14px; --ui-segc-gap: 6px; }
.ui-segc[data-size="lg"] { --ui-segc-h: 32px; --ui-segc-px: 12px; --ui-segc-icon: 16px; --ui-segc-gap: 8px; }
.ui-segc[data-full] { display: flex; width: 100%; }
.ui-segc[data-disabled] { opacity: 0.5; pointer-events: none; }
.ui-segc *, .ui-segc *::before, .ui-segc *::after { box-sizing: border-box; }
:where(.ui-segc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
:where(.ui-segc) svg { display: block; flex: none; }

/* Scrolls sideways only when it doesn't fit; the padding keeps focus rings from being cut off */
.ui-segc__scroller {
  position: relative;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  padding: var(--ui-segc-pad);
  border-radius: inherit;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-mask-image: linear-gradient(to right, transparent, #000 var(--ui-segc-fade-l), #000 calc(100% - var(--ui-segc-fade-r)), transparent);
  mask-image: linear-gradient(to right, transparent, #000 var(--ui-segc-fade-l), #000 calc(100% - var(--ui-segc-fade-r)), transparent);
  transition: --ui-segc-fade-l 160ms ease, --ui-segc-fade-r 160ms ease;
}
.ui-segc__scroller::-webkit-scrollbar { display: none; }

.ui-segc__track {
  position: relative;
  display: flex;
  width: max-content;
  min-width: 100%;
  /* Horizontal drags move the indicator; vertical ones still scroll the page */
  touch-action: pan-y;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
/* When it scrolls, swipes scroll it instead of dragging the indicator */
.ui-segc[data-overflow] .ui-segc__track { touch-action: pan-x pan-y; }
/* Equal segments, each as wide as the widest one needs */
.ui-segc[data-full] .ui-segc__track { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(var(--ui-segc-min), 1fr); }
.ui-segc[data-ready] .ui-segc__track { transition: --ui-segc-min 200ms var(--ui-segc-ease); }

/* An option */
.ui-segc__opt {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  height: var(--ui-segc-h);
  padding: 0 var(--ui-segc-px);
  overflow: clip;
  border-radius: calc(var(--sb-radius, 7px) - 1px);
  white-space: nowrap;
  /* Hover washes are short and crisp, in and out */
  transition: color 90ms ease, background-color 90ms ease;
}
.ui-segc[data-ready]:not([data-full]) .ui-segc__opt { transition: color 90ms ease, background-color 90ms ease, width 200ms var(--ui-segc-ease); }
.ui-segc__opt[data-active] { color: var(--ui-segc-ink); }
.ui-segc__opt:disabled { opacity: 0.4; cursor: not-allowed; }
.ui-segc__opt:focus-visible { outline: 2px solid var(--ui-segc-focus); outline-offset: -2px; }
@media (hover: hover) {
  .ui-segc__opt:not([data-active]):not(:disabled):hover { background-color: var(--ui-segc-wash); }
}

.ui-segc__content { display: inline-flex; flex: none; align-items: center; gap: 6px; }
.ui-segc[data-size="sm"] .ui-segc__content { gap: 5px; }
.ui-segc__icon { display: grid; place-items: center; width: var(--ui-segc-icon); height: var(--ui-segc-icon); color: var(--sb-muted, rgba(0, 0, 0, 0.447)); transition: color 90ms ease; }
.ui-segc__opt[data-active] .ui-segc__icon { color: var(--ui-segc-ink); }
.ui-segc__icon svg, .ui-segc__icon img { width: 100%; height: 100%; }
/* Images fill the tile without leaving it, whatever their shape */
.ui-segc__icon { overflow: hidden; }
.ui-segc__icon img { display: block; object-fit: contain; }
.ui-segc__label { display: block; }

.ui-segc__count {
  display: inline-grid;
  place-items: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: var(--sb-radius-sm, 5px);
  background: var(--ui-segc-fill);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ui-segc-text);
  animation: ui-segc-in 200ms var(--ui-segc-ease) both;
}
.ui-segc__opt[data-active] .ui-segc__count { background: var(--ui-segc-card); box-shadow: 0 0 0 0.5px var(--ui-segc-line); color: var(--ui-segc-ink); }
.ui-segc[data-size="sm"] .ui-segc__count { min-width: 14px; height: 14px; padding: 0 3px; border-radius: calc(var(--sb-radius-sm, 5px) - 1px); font-size: 10px; line-height: 14px; }
.ui-segc__badge {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--sb-radius-sm, 5px);
  background: var(--ui-segc-accent-soft);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  color: var(--ui-segc-accent);
}
.ui-segc[data-size="sm"] .ui-segc__badge { height: 16px; padding: 0 5px; font-size: 10px; }

/* The indicator: left and right edges slide separately – the one facing the target leads a touch. Short and crisp */
.ui-segc__pill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 100%;
  z-index: 0;
  border-radius: calc(var(--sb-radius, 7px) - 1px);
  background: var(--ui-segc-fill);
  opacity: 0;
  pointer-events: none;
  transition: left 200ms var(--ui-segc-ease), right 200ms var(--ui-segc-ease), scale 120ms var(--ui-segc-ease), opacity 120ms ease;
}
.ui-segc__pill[data-dir="right"] { transition-duration: 220ms, 160ms, 120ms, 120ms; }
.ui-segc__pill[data-dir="left"] { transition-duration: 160ms, 220ms, 120ms, 120ms; }
/* Press feedback: the indicator gives a little while held or dragged */
.ui-segc[data-pressed]:not([data-variant="underline"]) .ui-segc__pill { scale: 0.97; }

/* Buttons (default): separate chips with a hairline; the light-gray fill slides to the active one.
   The control reaches a few px past its box so focus rings are never clipped, and still lines up with its neighbours */
.ui-segc[data-variant="buttons"] { --ui-segc-pad: var(--ui-segc-ring); margin: calc(var(--ui-segc-ring) * -1); max-width: calc(100% + var(--ui-segc-ring) * 2); }
.ui-segc[data-variant="buttons"][data-full] { width: calc(100% + var(--ui-segc-ring) * 2); }
.ui-segc[data-variant="buttons"] .ui-segc__track { gap: var(--ui-segc-gap); }
.ui-segc[data-variant="buttons"] .ui-segc__opt { box-shadow: inset 0 0 0 0.5px var(--ui-segc-line); }
.ui-segc[data-variant="buttons"] .ui-segc__opt:focus-visible { outline-offset: 2px; }

/* Tray: a compact light-gray track with a white raised pill */
.ui-segc[data-variant="tray"] { background: var(--ui-segc-track); }
.ui-segc[data-variant="tray"] .ui-segc__opt { height: calc(var(--ui-segc-h) - var(--ui-segc-pad) * 2); }
.ui-segc[data-variant="tray"] .ui-segc__pill { background: var(--ui-segc-card); box-shadow: var(--ui-segc-card-shadow); }

/* Underline: text tabs on a hairline */
.ui-segc[data-variant="underline"] { --ui-segc-px: 2px; --ui-segc-gap: 20px; border-radius: 0; box-shadow: inset 0 -0.5px 0 var(--ui-segc-line); }
.ui-segc[data-variant="underline"] .ui-segc__scroller { padding: 0; }
.ui-segc[data-variant="underline"]:not([data-full]) .ui-segc__track { gap: var(--ui-segc-gap); }
.ui-segc[data-variant="underline"][data-full] { --ui-segc-px: 10px; }
.ui-segc[data-variant="underline"] .ui-segc__opt { height: calc(var(--ui-segc-h) + 6px); }
.ui-segc[data-variant="underline"] .ui-segc__opt:focus-visible { outline-offset: -2px; }
.ui-segc[data-variant="underline"] .ui-segc__pill { top: auto; height: 1.5px; border-radius: 1.5px 1.5px 0 0; background: var(--ui-segc-ink); }
@media (hover: hover) {
  .ui-segc[data-variant="underline"] .ui-segc__opt:not([data-active]):not(:disabled):hover { background-color: transparent; color: var(--ui-segc-hover-text); }
}

@keyframes ui-segc-in { from { opacity: 0; transform: translateY(2px); filter: blur(2px); } to { opacity: 1; transform: none; filter: none; } }

/* Touch screens: every option at least 40px tall */
@media (hover: none) and (pointer: coarse) {
  .ui-segc[data-size] { --ui-segc-h: 40px; }
  .ui-segc[data-size="lg"] { --ui-segc-h: 44px; }
  .ui-segc[data-variant="tray"][data-size] { --ui-segc-h: 44px; }
  .ui-segc[data-variant="underline"] .ui-segc__opt { height: var(--ui-segc-h); }
}
@media (prefers-reduced-motion: reduce) {
  .ui-segc *, .ui-segc *::before, .ui-segc *::after { animation: none !important; transition: none !important; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-segc {
  --ui-segc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-segc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-segc-hover-text: rgba(255, 255, 255, 0.78);
  --ui-segc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-segc-wash: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-segc-fill: rgba(255, 255, 255, 0.08);
  --ui-segc-track: var(--sb-subtle, rgba(255, 255, 255, 0.05));
  --ui-segc-card: var(--sb-surface, #2c2c2f);
  --ui-segc-card-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px rgba(0, 0, 0, 0.4);
  --ui-segc-accent: var(--sb-blue, #50b2fd);
  --ui-segc-accent-soft: rgba(77, 141, 255, 0.14);
  --ui-segc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-segc__icon { color: var(--sb-muted, rgba(254, 254, 254, 0.46)); }
:where(.dark, [data-theme="dark"]) .ui-segc__opt[data-active] .ui-segc__icon { color: var(--ui-segc-ink); }
</style>
