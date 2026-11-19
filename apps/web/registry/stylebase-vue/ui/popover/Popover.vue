<script lang="ts">
/** The element it is attached to: an element, or a function that returns one (read when it opens) */
export type PopoverAnchor =
  HTMLElement | null | (() => HTMLElement | null | undefined)

/** The first control inside that is shown and reachable by Tab */
const firstControl = (root: Element) =>
  [
    ...root.querySelectorAll<HTMLElement>(
      "input, textarea, select, button, [href], [tabindex]"
    ),
  ].find(
    (el) =>
      el.tabIndex >= 0 &&
      !(el as HTMLButtonElement).disabled &&
      el.getClientRects().length > 0
  )

/** The trigger: the anchor itself when it is a control, or its first control that isn't inside the popover */
function triggerOf(anchor: HTMLElement | null, panel: HTMLElement | null) {
  if (!anchor) return null
  if (anchor.matches("button, [href], input, [tabindex]")) return anchor
  for (const el of anchor.querySelectorAll<HTMLElement>(
    "button, [href], input, [tabindex]"
  ))
    if (!panel?.contains(el)) return el
  return null
}

/**
 * The side and edge it lands on: the preferred side, or the other one when that has more room; the edge it lines up
 * with switches when it would stick out. Beside it with no room either way, under or over it instead.
 */
function fitOf(
  el: HTMLElement,
  r: DOMRect,
  side: "top" | "bottom" | "left" | "right",
  align: "start" | "center" | "end",
  gap: number
) {
  const pad = 8
  const vw = document.documentElement.clientWidth || window.innerWidth
  const vh = window.innerHeight
  const w = el.offsetWidth
  const h = el.offsetHeight
  const room = {
    bottom: vh - r.bottom - gap - pad,
    top: r.top - gap - pad,
    right: vw - r.right - gap - pad,
    left: r.left - gap - pad,
  }
  const flip = {
    top: "bottom",
    bottom: "top",
    left: "right",
    right: "left",
  } as const
  let s: keyof typeof room = side
  let a = align
  if (
    room[s] < (s === "top" || s === "bottom" ? h : w) &&
    room[flip[s]] > room[s]
  )
    s = flip[s]
  if ((s === "left" || s === "right") && room[s] < w)
    s = room.bottom >= room.top ? "bottom" : "top"
  const [lo, hi, size, max] =
    s === "top" || s === "bottom"
      ? [r.left, r.right, w, vw]
      : [r.top, r.bottom, h, vh]
  if (a === "start" && lo + size > max - pad && hi - size >= pad) a = "end"
  else if (a === "end" && hi - size < pad && lo + size <= max - pad) a = "start"
  return { side: s, align: a }
}

/**
 * The anchor's box moved by less than a pixel, so the card placed against it lands on the whole pixel the old
 * placing rounded to
 */
function onPixels(
  r: DOMRect,
  el: HTMLElement,
  side: "top" | "bottom" | "left" | "right",
  align: "start" | "center" | "end",
  gap: number
) {
  // Where UI SDK puts it for a size; the old placing measured the card in whole pixels, UI SDK in exact ones
  const at = (w: number, h: number) => {
    const along = (lo: number, size: number, own: number) =>
      align === "start"
        ? lo
        : align === "end"
          ? lo + size - own
          : lo + size / 2 - own / 2
    return side === "top" || side === "bottom"
      ? [
          along(r.x, r.width, w),
          side === "bottom" ? r.bottom + gap : r.y - h - gap,
        ]
      : [
          side === "right" ? r.right + gap : r.x - w - gap,
          along(r.y, r.height, h),
        ]
  }
  const css = getComputedStyle(el)
  const [x, y] = at(parseFloat(css.width) || 0, parseFloat(css.height) || 0)
  const [ox, oy] = at(el.offsetWidth, el.offsetHeight)
  return new DOMRect(
    r.x + Math.round(ox) - x,
    r.y + Math.round(oy) - y,
    r.width,
    r.height
  )
}
</script>

<script setup lang="ts">
/*
 * Popover – a single self-contained component, clean style.
 * A small floating card attached to its trigger: a short form, a few settings, an explanation. It opens on the side
 * you ask for and flips to the other side (or edge) when there is no room, so it is always fully reachable; it lives
 * in the top layer, so no card's overflow cuts it. A press outside, Escape or tabbing away closes it, and the focus
 * goes back to the trigger. It fades and scales in from the side it is attached to.
 * UI SDK's popover runs it: the placing, the dismissal and the focus.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import { onBeforeUnmount, ref, useAttrs, watch, type VNode } from "vue"
import {
  Popover as Root,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
} from "@ui-sdk/vue/popover"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** Shows it – the Popover is always controlled; v-model:open works too */
    open: boolean
    /** Where it opens; it flips to the other side when there is no room */
    side?: "bottom" | "top" | "right" | "left"
    /** Which edges line up: start (left, or top beside it) · center · end */
    align?: "start" | "center" | "end"
    /** Gap to the trigger in px */
    offset?: number
    /** The element it is attached to – by default its parent element (wrap trigger and Popover in one element) */
    anchor?: PopoverAnchor
    /** A heading at the top – it also names the popover. Or the #title slot */
    title?: string
    /** A quiet line under the title – read out with it. Or the #description slot */
    description?: string
    /** The card's width – by default it fits its content */
    width?: number | string
    /** Moves the focus to the first control inside when it opens (or onto the card when there is none) */
    focusOnOpen?: boolean
    /** Only the placing and the open/close: no card, padding or type of its own – your class draws it */
    unstyled?: boolean
    role?: string
  }>(),
  {
    side: "bottom",
    align: "start",
    offset: 6,
    anchor: undefined,
    title: undefined,
    description: undefined,
    width: undefined,
    focusOnOpen: true,
    role: "dialog",
  }
)

const emit = defineEmits<{
  /** A press outside, Escape, or the focus leaving – set open to false here */
  close: []
  /** false at the same moments, for v-model:open */
  "update:open": [open: false]
}>()

const slots = defineSlots<{
  default?: () => VNode[]
  title?: () => VNode[]
  description?: () => VNode[]
}>()

const attrs = useAttrs()
const panel = ref<HTMLDivElement | null>(null)
defineExpose({ el: panel })

const close = () => {
  emit("close")
  emit("update:open", false)
}

// Open from the start (a demo, a restored view) leaves the focus where it is – only an opening moves it
const still = ref(props.open)
watch(
  () => props.open,
  (open) => {
    if (!open) still.value = false
  }
)

const anchorEl = () => {
  const a = props.anchor
  return (
    (typeof a === "function" ? a() : a) ?? panel.value?.parentElement ?? null
  )
}
const inside = (n: unknown) =>
  n instanceof Node && (!!panel.value?.contains(n) || !!anchorEl()?.contains(n))
// Read on every check, so it follows the anchor as it moves
// Shifted so the card lands on whole pixels, as before
const at = {
  getBoundingClientRect: () => {
    const r = anchorEl()?.getBoundingClientRect() ?? new DOMRect()
    return panel.value
      ? onPixels(r, panel.value, fit.value.side, fit.value.align, props.offset)
      : r
  },
}

function onOpenChange(
  next: boolean,
  details: { reason: string; event?: Event; cancel: () => void }
) {
  if (next) return
  // The trigger sits in the anchor: a press on it is the trigger's to handle. The focus closes it only when it
  // leaves the trigger or the card for somewhere else, not when it moves between them or comes from elsewhere
  const { reason, event } = details
  if (reason === "outside-press" && inside(event?.target))
    return details.cancel()
  if (reason === "focus-out" && event instanceof FocusEvent) {
    const [from, to] =
      event.type === "focusout"
        ? [event.target, event.relatedTarget]
        : [event.relatedTarget, event.target]
    if (!inside(from) || inside(to)) return details.cancel()
  }
  close()
}

const initialFocus = () =>
  panel.value ? (firstControl(panel.value) ?? panel.value) : null
const finalFocus = () => triggerOf(anchorEl(), panel.value)

// The side and edge it lands on, chosen as before: an edge that would stick out switches to the other one, and
// beside it with no room either way (a phone) it goes under or over. UI SDK places it there and keeps it on screen
const fit = ref({ side: props.side, align: props.align })
function refit() {
  const el = panel.value
  const a = anchorEl()
  if (!el || !a) {
    fit.value = { side: props.side, align: props.align }
    return
  }
  const next = fitOf(
    el,
    a.getBoundingClientRect(),
    props.side,
    props.align,
    props.offset
  )
  if (next.side !== fit.value.side || next.align !== fit.value.align)
    fit.value = next
}

// Tabbing out of the trigger closes it too, not only out of the card
function out(e: FocusEvent) {
  const to = e.relatedTarget
  if (
    anchorEl()?.contains(e.target as Node) &&
    !panel.value?.contains(e.target as Node) &&
    to &&
    !inside(to)
  )
    // Once the focus has landed, so closing doesn't send it back to the trigger
    setTimeout(close)
}

let off: (() => void) | null = null
function sync() {
  off?.()
  off = null
  if (!props.open) return
  refit()
  window.addEventListener("resize", refit)
  window.addEventListener("scroll", refit, true)
  document.addEventListener("focusout", out)
  // and when its own size changes
  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(refit)
  if (panel.value) ro?.observe(panel.value)
  off = () => {
    window.removeEventListener("resize", refit)
    window.removeEventListener("scroll", refit, true)
    document.removeEventListener("focusout", out)
    ro?.disconnect()
  }
}
watch(
  () => [props.open, props.side, props.align, props.offset, panel.value],
  sync,
  { flush: "post", immediate: true }
)
onBeforeUnmount(() => off?.())

const setPanel = (own: unknown) => (el: unknown) => {
  panel.value = el as HTMLDivElement | null
  if (typeof own === "function") own(el)
}

const hasTitle = () => !!props.title || !!slots.title
const hasDescription = () => !!props.description || !!slots.description
const px = (v: number | string) => (typeof v === "number" ? `${v}px` : v)
</script>

<template>
  <Root :open="open" @open-change="onOpenChange">
    <PopoverContent
      :anchor="at"
      :side="fit.side"
      :align="fit.align"
      :side-offset="offset"
      :initial-focus="still || !focusOnOpen ? 'none' : initialFocus"
      :final-focus="finalFocus"
    >
      <template #render="{ props: part }">
        <div
          v-bind="{ ...attrs, ...part }"
          :ref="setPanel(part.ref)"
          class="ui-popc"
          :data-unstyled="unstyled || undefined"
          :role="role"
          :aria-labelledby="
            hasTitle()
              ? (part['aria-labelledby'] as string | undefined)
              : (attrs['aria-labelledby'] as string | undefined)
          "
          :aria-describedby="
            hasDescription()
              ? (part['aria-describedby'] as string | undefined)
              : (attrs['aria-describedby'] as string | undefined)
          "
          tabindex="-1"
          :style="[
            part.style as any,
            width != null
              ? { width: px(width), maxWidth: 'calc(100vw - 16px)' }
              : undefined,
          ]"
        >
          <div v-if="hasTitle() || hasDescription()" class="ui-popc__head">
            <PopoverTitle v-if="hasTitle()">
              <template #render="{ props: t }">
                <p v-bind="t" class="ui-popc__title">
                  <slot name="title">{{ title }}</slot>
                </p>
              </template>
            </PopoverTitle>
            <PopoverDescription v-if="hasDescription()" class="ui-popc__desc">
              <slot name="description">{{ description }}</slot>
            </PopoverDescription>
          </div>
          <slot />
        </div>
      </template>
    </PopoverContent>
  </Root>
</template>

<style>
/* Colors and motion as variables – override them on .ui-popc (see Theming in the docs) */
.ui-popc {
  --ui-popc-surface: var(--sb-overlay, var(--sb-surface, #fefefe));
  --ui-popc-strong: var(--sb-main, #000000);
  --ui-popc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-popc-muted: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-popc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 12px 32px -8px rgba(0, 0, 0, 0.16));
  --ui-popc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));

  /* A white card in the top layer: a 0.5px edge and a soft drop */
  position: fixed;
  inset: auto;
  z-index: 1000;
  display: block;
  box-sizing: border-box;
  /* Never taller than the room on the side it opens on – it scrolls instead */
  max-height: min(calc(100vh - 16px), var(--available-height, 100vh));
  margin: 0;
  border: 0;
  transform-origin: top left;
  animation: ui-popc-in 220ms var(--ui-popc-ease) both;
  max-width: calc(100vw - 16px);
}
/* Unstyled: the browser's popover look switched off at no weight, so any class of yours wins */
:where(.ui-popc) { padding: 0; background: none; color: inherit; overflow: visible; }
/* The card itself – left out with unstyled, so your own classes draw it */
.ui-popc:not([data-unstyled]) {
  /* Fits its content up to 360px – a long URL or name wraps instead of stretching it; the width prop lifts the cap */
  max-width: min(360px, calc(100vw - 16px));
  padding: 14px;
  border-radius: calc(var(--sb-radius-lg, 10px) + 2px);
  background: var(--ui-popc-surface);
  box-shadow: var(--ui-popc-shadow);
  color: var(--ui-popc-ink);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  text-align: start;
  overflow: auto;
  overscroll-behavior: contain;
  -webkit-font-smoothing: antialiased;
}
.ui-popc::backdrop { display: none; }
.ui-popc:focus { outline: none; }
.ui-popc *, .ui-popc *::before, .ui-popc *::after { box-sizing: border-box; }

/* It grows out of the side and edge it is attached to */
.ui-popc[data-align="end"] { transform-origin: top right; }
.ui-popc[data-align="center"] { transform-origin: top center; }
.ui-popc[data-side="top"] { transform-origin: bottom left; animation-name: ui-popc-in-up; }
.ui-popc[data-side="top"][data-align="end"] { transform-origin: bottom right; }
.ui-popc[data-side="top"][data-align="center"] { transform-origin: bottom center; }
.ui-popc[data-side="right"] { transform-origin: top left; animation-name: ui-popc-in-right; }
.ui-popc[data-side="right"][data-align="end"] { transform-origin: bottom left; }
.ui-popc[data-side="right"][data-align="center"] { transform-origin: center left; }
.ui-popc[data-side="left"] { transform-origin: top right; animation-name: ui-popc-in-left; }
.ui-popc[data-side="left"][data-align="end"] { transform-origin: bottom right; }
.ui-popc[data-side="left"][data-align="center"] { transform-origin: center right; }

.ui-popc__head { display: grid; gap: 2px; min-width: 0; }
.ui-popc__head:not(:last-child) { margin-bottom: 12px; }
.ui-popc__title { margin: 0; font-weight: 500; color: var(--ui-popc-strong); overflow-wrap: anywhere; }
.ui-popc__desc { margin: 0; font-size: 12px; line-height: 16px; color: var(--ui-popc-muted); overflow-wrap: anywhere; }

@keyframes ui-popc-in { from { opacity: 0; transform: scale(0.96) translateY(-4px); } }
@keyframes ui-popc-in-up { from { opacity: 0; transform: scale(0.96) translateY(4px); } }
@keyframes ui-popc-in-right { from { opacity: 0; transform: scale(0.96) translateX(-4px); } }
@keyframes ui-popc-in-left { from { opacity: 0; transform: scale(0.96) translateX(4px); } }

/* Touch screens: 15px text, so it reads like the rest of a phone UI */
@media (pointer: coarse) {
  .ui-popc:not([data-unstyled]) { padding: 16px; font-size: 15px; line-height: 22px; }
  .ui-popc__desc { font-size: 13px; line-height: 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-popc { animation-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-popc {
  --ui-popc-surface: var(--sb-overlay, var(--sb-surface, #1b1b1e));
  --ui-popc-strong: var(--sb-main, #ffffff);
  --ui-popc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-popc-muted: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-popc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.14)), 0 12px 32px -8px rgba(0, 0, 0, 0.6));
  color-scheme: dark;
}
</style>
