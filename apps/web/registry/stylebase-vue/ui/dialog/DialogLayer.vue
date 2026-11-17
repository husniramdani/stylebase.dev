<script lang="ts">
/** How long the way out takes – the backdrop and the card fade, a sheet slides down */
const EXIT_MS = 200

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

const FOCUSABLE =
  "input, textarea, select, button, [href], [tabindex], [contenteditable='true']"

/** The controls inside that are shown and reachable by Tab */
const controls = (root: Element | null) =>
  root
    ? [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) =>
          el.tabIndex >= 0 &&
          !(el as HTMLButtonElement).disabled &&
          el.getClientRects().length > 0
      )
    : []
const firstControl = (root: Element | null) => controls(root)[0] ?? null

/** Contained: Tab and Shift+Tab go round inside, like the browser does for a modal */
function trapTab(e: KeyboardEvent, root: HTMLElement) {
  const list = controls(root)
  if (!list.length) return e.preventDefault()
  const first = list[0]
  const last = list[list.length - 1]
  const at = document.activeElement
  const outside = !at || !list.includes(at as HTMLElement)
  if (e.shiftKey && (at === first || outside)) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && (at === last || outside)) {
    e.preventDefault()
    first.focus()
  }
}

/** The page stops scrolling while a dialog is open – counted, so stacked dialogs unlock only once the last closes */
let locks = 0
let saved: { overflow: string; gutter: string } | null = null
function lockScroll() {
  if (locks++ > 0) return
  const html = document.documentElement
  // The scrollbar's room is kept, so the page doesn't shift sideways
  const bar = window.innerWidth - html.clientWidth
  saved = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter }
  html.style.overflow = "hidden"
  if (bar > 0) html.style.scrollbarGutter = "stable"
}
function unlockScroll() {
  if (--locks > 0 || !saved) return
  locks = 0
  const html = document.documentElement
  html.style.overflow = saved.overflow
  html.style.scrollbarGutter = saved.gutter
  saved = null
}

/** The control that gets the focus on open: an element, or a function that returns one */
export type InitialFocus = HTMLElement | null | (() => HTMLElement | null | undefined)
</script>

<script setup lang="ts">
/*
 * The layer Dialog and AlertDialog build on: a native <dialog> opened with showModal() (or show() when contained),
 * the focus inside and back, the page locked, Escape and the backdrop, and the way out. Not used on its own.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch,
  type CSSProperties,
} from "vue"

import { visible } from "./open-state"

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  open: boolean
  title?: string
  description?: string
  size: "sm" | "md" | "lg"
  width?: number | string
  initialFocus?: InitialFocus
  contained?: boolean
  closeOnBackdrop: boolean
  opener: { current: HTMLElement | null }
  alert?: boolean
  busy?: boolean
  close?: { label: string; onClick: () => void }
}>()

const emit = defineEmits<{ dismiss: [] }>()

const attrs = useAttrs()
const slots = useSlots()
const uid = useId()
const titleId = `${uid}-title`
const descId = `${uid}-desc`
const layer = ref<HTMLDialogElement | null>(null)
const panel = ref<HTMLDivElement | null>(null)
// Contained and open from the first render (a demo, a restored view) leaves the focus where it is, until it closes
let firstOpen = props.open

// Shown while open and through the way out; a new open during the way out picks it up again
const shown = ref(props.open)
const leaving = ref(false)
watch(
  () => props.open,
  (open) => {
    firstOpen = false
    if (open) {
      shown.value = true
      leaving.value = false
    } else if (shown.value) leaving.value = true
  }
)
watch(leaving, (on, _, onCleanup) => {
  if (!on) return
  const t = window.setTimeout(
    () => {
      shown.value = false
      leaving.value = false
    },
    reduced() ? 0 : EXIT_MS
  )
  onCleanup(() => window.clearTimeout(t))
})

// Open: into the top layer (or in place when contained), the page locked, the focus inside; closed: all undone
function activate(el: HTMLDialogElement) {
  const modal = !props.contained
  const takes = modal || !firstOpen
  const was = document.activeElement as HTMLElement | null
  // One that leaves the focus alone has no way back yet – it is where the focus last comes in from (below)
  let back = takes ? (props.opener.current ?? was) : null
  // eslint-disable-next-line vue/no-mutating-props -- it clears the opener passed in
  props.opener.current = null
  if (!el.open) {
    if (modal) el.showModal()
    else el.show()
  }
  if (modal) lockScroll()
  if (!takes) {
    // show() itself moves the focus onto the card; give it back
    if (el.contains(document.activeElement)) {
      if (was && was !== document.body) was.focus({ preventScroll: true })
      else (document.activeElement as HTMLElement).blur()
    }
  } else {
    const pick = props.initialFocus
    const target =
      (typeof pick === "function" ? pick() : pick) ??
      el.querySelector<HTMLElement>("[data-autofocus]") ??
      firstControl(el.querySelector(".ui-dlgc__body")) ??
      firstControl(el.querySelector(".ui-dlgc__foot")) ??
      firstControl(el) ??
      panel.value
    target?.focus({ preventScroll: true })
  }
  const enter = (e: FocusEvent) => {
    const from = e.relatedTarget
    if (!takes && from instanceof HTMLElement && !el.contains(from)) back = from
  }

  // Escape: the native cancel when modal, a key listener when contained
  const cancel = (e: Event) => {
    e.preventDefault()
    if (!props.busy) emit("dismiss")
  }
  // Closed by the browser itself (a second Escape) – tell the owner; while busy it opens again
  const closed = () => {
    if (el.open) return
    if (!props.busy) return emit("dismiss")
    if (modal) el.showModal()
    else el.show()
  }
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      // Keeps a page's own Escape (closing a detail view) from firing as well
      e.stopPropagation()
      if (!modal && !e.defaultPrevented) cancel(e)
    }
    if (e.key === "Tab" && !modal) trapTab(e, el)
  }
  el.addEventListener("cancel", cancel)
  el.addEventListener("close", closed)
  el.addEventListener("keydown", key)
  el.addEventListener("focusin", enter)
  return () => {
    el.removeEventListener("cancel", cancel)
    el.removeEventListener("close", closed)
    el.removeEventListener("keydown", key)
    el.removeEventListener("focusin", enter)
    const inside = el.contains(document.activeElement)
    if (el.open) el.close()
    if (modal) unlockScroll()
    const at = document.activeElement
    if (back?.isConnected && (inside || !at || at === document.body))
      back.focus({ preventScroll: true })
  }
}

let deactivate: (() => void) | null = null
const sync = () => {
  deactivate?.()
  deactivate = shown.value && layer.value ? activate(layer.value) : null
}
onMounted(sync)
watch(shown, sync, { flush: "post" })
onBeforeUnmount(() => {
  deactivate?.()
  deactivate = null
})

// A press that starts and ends on the backdrop closes it; when it can't, the card gives a small nudge instead
let downOnBackdrop = false
function onBackdrop(e: MouseEvent) {
  const hit = downOnBackdrop && e.target === e.currentTarget
  downOnBackdrop = false
  if (!hit || leaving.value) return
  if (props.closeOnBackdrop && !props.busy) return emit("dismiss")
  if (!reduced())
    panel.value?.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.012)" },
        { transform: "scale(1)" },
      ],
      { duration: 240, easing: "ease-out" }
    )
}

const hasDescription = () =>
  !!props.description || visible(slots.description?.()).length > 0
const panelStyle = computed(() =>
  props.width != null
    ? ({
        "--ui-dlgc-w":
          typeof props.width === "number" ? `${props.width}px` : props.width,
      } as CSSProperties)
    : undefined
)
</script>

<template>
  <dialog
    v-if="shown"
    v-bind="attrs"
    ref="layer"
    class="ui-dlgc"
    :role="alert ? 'alertdialog' : (attrs.role as string | undefined)"
    :aria-modal="contained ? true : undefined"
    :aria-labelledby="titleId"
    :aria-describedby="
      hasDescription() ? descId : (attrs['aria-describedby'] as string | undefined)
    "
    :aria-busy="busy || undefined"
    :data-contained="contained || undefined"
    :data-leaving="leaving || undefined"
    @pointerdown="(e) => (downOnBackdrop = e.target === e.currentTarget)"
    @click="onBackdrop"
  >
    <div
      ref="panel"
      class="ui-dlgc__panel"
      :data-size="size"
      :data-alert="alert || undefined"
      tabindex="-1"
      :style="panelStyle"
    >
      <div class="ui-dlgc__head">
        <div class="ui-dlgc__heading">
          <h2 :id="titleId" class="ui-dlgc__title">
            <slot name="title">{{ title }}</slot>
          </h2>
          <p v-if="hasDescription()" :id="descId" class="ui-dlgc__desc">
            <slot name="description">{{ description }}</slot>
          </p>
        </div>
        <button
          v-if="close"
          type="button"
          class="ui-dlgc__close"
          :aria-label="close.label"
          :title="close.label"
          @click="close.onClick"
        >
          <!-- Cancel01 – Hugeicons Free (MIT, © Hugeicons, hugeicons.com) -->
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
            <path
              d="M18 6L6.00081 17.9992M17.9992 18L6 6.00085"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
      <div v-if="visible(slots.default?.()).length" class="ui-dlgc__body">
        <slot />
      </div>
      <div v-if="visible(slots.footer?.()).length" class="ui-dlgc__foot">
        <slot name="footer" />
      </div>
    </div>
  </dialog>
</template>

<style>
/* Colors and motion as variables – override them on .ui-dlgc (see Theming in the docs) */
.ui-dlgc {
  --ui-dlgc-scrim: rgba(0, 0, 0, 0.16);
  --ui-dlgc-surface: var(--sb-overlay, var(--sb-surface, #ffffff));
  --ui-dlgc-strong: var(--sb-ink, #000000);
  --ui-dlgc-ink: var(--sb-ink, rgba(0, 0, 0, 0.88));
  --ui-dlgc-text: rgba(0, 0, 0, 0.61);
  --ui-dlgc-icon: var(--sb-muted, rgba(0, 0, 0, 0.45));
  --ui-dlgc-line: var(--sb-border, rgba(0, 0, 0, 0.07));
  --ui-dlgc-wash: rgba(0, 0, 0, 0.04);
  --ui-dlgc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 24px 48px -12px rgba(0, 0, 0, 0.22), 0 4px 12px -4px rgba(0, 0, 0, 0.06));
  --ui-dlgc-btn: var(--sb-surface, #ffffff);
  --ui-dlgc-btn-shadow: 0 0 0 0.5px var(--sb-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-dlgc-btn-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 3px 0 rgba(0, 0, 0, 0.07);
  --ui-dlgc-solid: var(--sb-primary, rgba(0, 0, 0, 0.88));
  --ui-dlgc-solid-hover: rgba(0, 0, 0, 0.8);
  --ui-dlgc-on-solid: var(--sb-on-primary, #fcfcfc);
  --ui-dlgc-danger: var(--sb-danger, #c4320a);
  --ui-dlgc-danger-bg: rgba(240, 68, 56, 0.08);
  --ui-dlgc-danger-bg-hover: rgba(240, 68, 56, 0.13);
  --ui-dlgc-focus: var(--sb-focus, rgba(0, 96, 226, 0.7));
  --ui-dlgc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));

  /* The layer: the whole window (or its frame when contained), dimmed, the card in the middle */
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 24px 16px;
  border: 0;
  background: var(--ui-dlgc-scrim);
  color: var(--ui-dlgc-ink);
  overflow: hidden;
  overscroll-behavior: contain;
  container: ui-dlgc / size;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  text-align: start;
  -webkit-font-smoothing: antialiased;
  animation: ui-dlgc-scrim 180ms ease both;
}
.ui-dlgc:not([open]) { display: none; }
.ui-dlgc::backdrop { background: transparent; }
.ui-dlgc[data-contained] { position: absolute; z-index: 70; }
.ui-dlgc *, .ui-dlgc *::before, .ui-dlgc *::after { box-sizing: border-box; }

/* The card: white with a 0.5px edge and a soft drop; the header and the actions stay, the content scrolls */
.ui-dlgc__panel {
  --ui-dlgc-w: 480px;
  position: relative;
  display: flex;
  flex-direction: column;
  width: var(--ui-dlgc-w);
  max-width: 100%;
  max-height: 100%;
  min-height: 0;
  border-radius: calc(var(--sb-radius-lg, 10px) + 4px);
  background: var(--ui-dlgc-surface);
  box-shadow: var(--ui-dlgc-shadow);
  /* Normally only the content scrolls; when even the title and the actions don't fit (a short frame, a phone on its
     side) the whole card scrolls, so the actions stay reachable */
  overflow: hidden auto;
  animation: ui-dlgc-in 240ms var(--ui-dlgc-ease) both;
}
.ui-dlgc__panel[data-size="sm"] { --ui-dlgc-w: 400px; }
.ui-dlgc__panel[data-size="lg"] { --ui-dlgc-w: 720px; }
.ui-dlgc__panel:focus { outline: none; }

/* Title and quiet line; the × sits on the title's first line */
.ui-dlgc__head {
  display: flex;
  flex: none;
  align-items: flex-start;
  gap: 12px;
  padding-block: 16px 0;
  padding-inline: 20px 12px;
}
.ui-dlgc__head:not(:has(.ui-dlgc__close)) { padding-inline-end: 20px; }
.ui-dlgc__head:last-child { padding-bottom: 20px; }
.ui-dlgc__panel[data-alert] .ui-dlgc__head { padding-top: 20px; }
.ui-dlgc__heading { display: grid; flex: 1; gap: 4px; min-width: 0; }
.ui-dlgc__title { margin: 0; font-size: 15px; line-height: 22px; font-weight: 500; letter-spacing: -0.005em; color: var(--ui-dlgc-strong); overflow-wrap: anywhere; }
.ui-dlgc__desc { margin: 0; color: var(--ui-dlgc-text); overflow-wrap: anywhere; }

.ui-dlgc__close {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  margin: -3px 0 0;
  padding: 0;
  border: 0;
  border-radius: var(--sb-radius, 6px);
  background: transparent;
  color: var(--ui-dlgc-icon);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease, transform 160ms var(--ui-dlgc-ease);
}
.ui-dlgc__close svg { display: block; width: 15px; height: 15px; }
.ui-dlgc__close:hover { background: var(--ui-dlgc-wash); color: var(--ui-dlgc-ink); }
.ui-dlgc__close:active { transform: scale(0.94); }

/*
 * The content scrolls between the fixed header and footer. A hairline shows at the top once it is scrolled and at
 * the bottom while there is more – drawn by covers that scroll along with the content, so no script is needed
 */
.ui-dlgc__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 12px 20px 20px;
  overflow: auto;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
  background:
    linear-gradient(var(--ui-dlgc-surface) 0 0) top / 100% 2px no-repeat local,
    linear-gradient(var(--ui-dlgc-surface) 0 0) bottom / 100% 2px no-repeat local,
    linear-gradient(var(--ui-dlgc-line) 0 0) top / 100% 1px no-repeat scroll,
    linear-gradient(var(--ui-dlgc-line) 0 0) bottom / 100% 1px no-repeat scroll,
    var(--ui-dlgc-surface);
}

/* The actions, aligned to the end; they wrap onto a second line rather than squeezing */
.ui-dlgc__foot {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 0 16px 16px;
}
.ui-dlgc__body + .ui-dlgc__foot { padding-top: 0; }
.ui-dlgc__head + .ui-dlgc__foot { padding-top: 20px; }

/* AlertDialog's own two buttons – the clean Button's secondary, dark chip and red fill */
.ui-dlgc__btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  min-width: 0;
  max-width: 100%;
  margin: 0;
  padding: 0 10px;
  border: 0;
  border-radius: var(--sb-radius, 6px);
  background: var(--ui-dlgc-btn);
  box-shadow: var(--ui-dlgc-btn-shadow);
  color: var(--ui-dlgc-strong);
  font: inherit;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, box-shadow 140ms ease, color 140ms ease, transform 160ms var(--ui-dlgc-ease), opacity 140ms ease;
}
.ui-dlgc__btn:hover:not(:disabled) { box-shadow: var(--ui-dlgc-btn-shadow-hover); }
.ui-dlgc__btn[data-tone="primary"] { background: var(--ui-dlgc-solid); box-shadow: none; color: var(--ui-dlgc-on-solid); }
.ui-dlgc__btn[data-tone="primary"]:hover { background: var(--ui-dlgc-solid-hover); box-shadow: none; }
.ui-dlgc__btn[data-tone="danger"] { background: var(--ui-dlgc-danger-bg); box-shadow: none; color: var(--ui-dlgc-danger); }
.ui-dlgc__btn[data-tone="danger"]:hover { background: var(--ui-dlgc-danger-bg-hover); box-shadow: none; }
.ui-dlgc__btn:active:not(:disabled):not([data-busy]) { transform: scale(0.97); }
.ui-dlgc__btn:disabled { opacity: 0.4; cursor: default; }
.ui-dlgc__btn-label { overflow: hidden; text-overflow: ellipsis; }
/* Busy: the label keeps the width, a small arc turns in its place */
.ui-dlgc__btn[data-busy] { cursor: progress; }
.ui-dlgc__btn[data-busy] .ui-dlgc__btn-label { visibility: hidden; }
.ui-dlgc__spin {
  position: absolute;
  inset: 0;
  width: 14px;
  height: 14px;
  margin: auto;
  border: 1.5px solid currentColor;
  border-inline-end-color: transparent;
  border-radius: 50%;
  animation: ui-dlgc-turn 700ms linear infinite;
}

.ui-dlgc :is(.ui-dlgc__close, .ui-dlgc__btn):focus-visible {
  outline: 2px solid var(--ui-dlgc-focus);
  outline-offset: 2px;
}

/* The way out: the backdrop fades, the card shrinks a little as it goes */
.ui-dlgc[data-leaving] { pointer-events: none; animation: ui-dlgc-scrim-out 200ms ease both; }
.ui-dlgc[data-leaving] .ui-dlgc__panel { animation: ui-dlgc-out 150ms ease-in both; }

@keyframes ui-dlgc-scrim { from { background-color: transparent; } }
@keyframes ui-dlgc-scrim-out { to { background-color: transparent; } }
@keyframes ui-dlgc-in { from { opacity: 0; transform: translateY(6px) scale(0.97); } }
@keyframes ui-dlgc-out { to { opacity: 0; transform: scale(0.98); } }
@keyframes ui-dlgc-sheet-in { from { transform: translateY(100%); } }
@keyframes ui-dlgc-sheet-out { to { transform: translateY(100%); } }
@keyframes ui-dlgc-turn { to { transform: rotate(1turn); } }

/*
 * Phones (or a narrow frame): a sheet from the bottom – full width, the actions within the thumb's reach and above
 * the home bar, the content scrolling under the title
 */
@container ui-dlgc (max-width: 520px) {
  .ui-dlgc__panel {
    /* Out over the layer's padding to the edges and the bottom; at least 40px of backdrop stay above it */
    width: calc(100% + 32px);
    max-width: none;
    max-height: calc(100% + 8px);
    margin: auto -16px -24px;
    border-end-start-radius: 0;
    border-end-end-radius: 0;
    animation: ui-dlgc-sheet-in 320ms var(--ui-dlgc-ease) both;
  }
  .ui-dlgc__foot, .ui-dlgc__head:last-child { padding-bottom: max(16px, env(safe-area-inset-bottom)); }
  .ui-dlgc__panel[data-alert] .ui-dlgc__btn { flex: 1 1 0; }
  .ui-dlgc[data-leaving] .ui-dlgc__panel { animation: ui-dlgc-sheet-out 200ms cubic-bezier(0.4, 0, 1, 1) both; }
}

/* Touch screens: bigger targets – the look stays */
@media (pointer: coarse) {
  .ui-dlgc__btn { height: 36px; padding: 0 14px; }
  .ui-dlgc__close { width: 32px; height: 32px; margin: -5px -2px 0 0; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-dlgc, .ui-dlgc__panel, .ui-dlgc[data-leaving], .ui-dlgc[data-leaving] .ui-dlgc__panel { animation-duration: 1ms; }
  .ui-dlgc__spin { animation-duration: 1.6s; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-dlgc {
  --ui-dlgc-scrim: rgba(0, 0, 0, 0.5);
  --ui-dlgc-surface: var(--sb-overlay, var(--sb-surface, #1b1b1e));
  --ui-dlgc-strong: var(--sb-ink, #ffffff);
  --ui-dlgc-ink: var(--sb-ink, rgba(255, 255, 255, 0.9));
  --ui-dlgc-text: rgba(255, 255, 255, 0.62);
  --ui-dlgc-icon: var(--sb-muted, rgba(255, 255, 255, 0.46));
  --ui-dlgc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-dlgc-wash: rgba(255, 255, 255, 0.06);
  --ui-dlgc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.14)), 0 24px 48px -12px rgba(0, 0, 0, 0.6));
  --ui-dlgc-btn: #232326;
  --ui-dlgc-btn-shadow: 0 0 0 0.5px var(--sb-border, rgba(255, 255, 255, 0.12)), 0 1px 2px rgba(0, 0, 0, 0.4);
  --ui-dlgc-btn-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.18)), 0 1px 3px rgba(0, 0, 0, 0.45);
  --ui-dlgc-solid: var(--sb-primary, rgba(255, 255, 255, 0.9));
  --ui-dlgc-solid-hover: rgba(255, 255, 255, 0.82);
  --ui-dlgc-on-solid: var(--sb-on-primary, #161618);
  --ui-dlgc-danger: var(--sb-danger, #ff8a7a);
  --ui-dlgc-danger-bg: rgba(255, 107, 95, 0.14);
  --ui-dlgc-danger-bg-hover: rgba(255, 107, 95, 0.2);
  --ui-dlgc-focus: var(--sb-focus, rgba(77, 141, 255, 0.8));
  color-scheme: dark;
}

/* Hover of the dark chip follows its fill – also a brand color from --sb-primary */
@supports (color: color-mix(in srgb, red 50%, transparent)) {
  .ui-dlgc { --ui-dlgc-solid-hover: color-mix(in srgb, var(--ui-dlgc-solid) 91%, transparent); }
}
</style>
