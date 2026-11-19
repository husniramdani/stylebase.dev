<script lang="ts">
const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

const FOCUSABLE =
  "input, textarea, select, button, [href], [tabindex], [contenteditable='true']"

/** The first control inside that is shown and reachable by Tab */
const firstControl = (root: Element | null) =>
  (root
    ? [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].find(
        (el) =>
          el.tabIndex >= 0 &&
          !(el as HTMLButtonElement).disabled &&
          el.getClientRects().length > 0
      )
    : undefined) ?? null

/** The control that gets the focus on open: an element, or a function that returns one */
export type InitialFocus =
  HTMLElement | null | (() => HTMLElement | null | undefined)
</script>

<script setup lang="ts">
/*
 * The layer Dialog and AlertDialog build on: UI SDK's dialog content with the card inside – the title, the quiet
 * line, the content and the actions – the first control focused, and the backdrop press. Not used on its own.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import {
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/vue/alert-dialog"
import {
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/vue/dialog"
import {
  computed,
  ref,
  useAttrs,
  useSlots,
  watch,
  type CSSProperties,
} from "vue"

import { visible } from "./open-state"

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  open: boolean
  /** Which UI SDK parts – an alert dialog's, or a dialog's (also a contained alert) */
  kind: "dialog" | "alert"
  title?: string
  description?: string
  size: "sm" | "md" | "lg"
  width?: number | string
  initialFocus?: InitialFocus
  contained?: boolean
  alert?: boolean
  /** A press on the backdrop – without it the card gives a small nudge */
  onBackdrop?: () => void
}>()

const attrs = useAttrs()
const slots = useSlots()
const Content = computed(() =>
  props.kind === "alert" ? AlertDialogContent : DialogContent
)
const Title = computed(() =>
  props.kind === "alert" ? AlertDialogTitle : DialogTitle
)
const Description = computed(() =>
  props.kind === "alert" ? AlertDialogDescription : DialogDescription
)
const panel = ref<HTMLDivElement | null>(null)

// Contained and open from the first render (a demo, a restored view) leaves the focus where it is, until it closes;
// that time the way back is where the focus last came in from
const still = ref(!!props.contained && props.open)
const quiet = ref(still.value)
watch(
  () => props.open,
  (open) => {
    if (open) quiet.value = still.value
    else still.value = false
  }
)
let from: HTMLElement | null = null
function onFocusIn(e: FocusEvent) {
  const at = e.relatedTarget
  if (
    at instanceof HTMLElement &&
    !(e.currentTarget as HTMLElement).contains(at)
  )
    from = at
}

function firstFocus() {
  const el = panel.value?.parentElement
  if (!el) return null
  const pick = props.initialFocus
  return (
    (typeof pick === "function" ? pick() : pick) ??
    el.querySelector<HTMLElement>("[data-autofocus]") ??
    firstControl(el.querySelector(".ui-dlgc__body")) ??
    firstControl(el.querySelector(".ui-dlgc__foot")) ??
    firstControl(el) ??
    panel.value
  )
}

// A press that starts and ends on the backdrop closes it; when it can't, the card gives a small nudge instead
let downOnBackdrop = false
function pressBackdrop(e: MouseEvent, leaving: boolean, busy: boolean) {
  const hit = downOnBackdrop && e.target === e.currentTarget
  downOnBackdrop = false
  if (!hit || leaving) return
  if (props.onBackdrop && !busy) return props.onBackdrop()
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
  <component
    :is="Content"
    v-bind="attrs"
    :inline="contained"
    :initial-focus="still ? 'none' : firstFocus"
    :final-focus="quiet ? () => from : undefined"
  >
    <template #render="{ props: part, state }">
      <div
        v-bind="part"
        class="ui-dlgc"
        :aria-modal="contained || (part['aria-modal'] as boolean | undefined)"
        :aria-busy="state.pending || undefined"
        :data-contained="contained || undefined"
        :data-leaving="!state.open || undefined"
        @focusin="onFocusIn"
        @pointerdown="
          (e: PointerEvent) => (downOnBackdrop = e.target === e.currentTarget)
        "
        @click="(e: MouseEvent) => pressBackdrop(e, !state.open, state.pending)"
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
              <component :is="Title" class="ui-dlgc__title">
                <slot name="title">{{ title }}</slot>
              </component>
              <component
                :is="Description"
                v-if="hasDescription()"
                class="ui-dlgc__desc"
              >
                <slot name="description">{{ description }}</slot>
              </component>
            </div>
            <slot name="close" />
          </div>
          <div v-if="visible(slots.default?.()).length" class="ui-dlgc__body">
            <slot />
          </div>
          <div
            v-if="visible(slots.footer?.({ busy: state.pending })).length"
            class="ui-dlgc__foot"
          >
            <slot name="footer" :busy="state.pending" />
          </div>
        </div>
      </div>
    </template>
  </component>
</template>

<style>
/* Colors and motion as variables – override them on .ui-dlgc (see Theming in the docs) */
.ui-dlgc {
  --ui-dlgc-scrim: rgba(0, 0, 0, 0.16);
  --ui-dlgc-surface: var(--sb-overlay, var(--sb-surface, #fefefe));
  --ui-dlgc-strong: var(--sb-main, #000000);
  --ui-dlgc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-dlgc-text: rgba(0, 0, 0, 0.61);
  --ui-dlgc-icon: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-dlgc-line: var(--sb-border, rgba(0, 0, 0, 0.07));
  --ui-dlgc-wash: rgba(0, 0, 0, 0.04);
  --ui-dlgc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 24px 48px -12px rgba(0, 0, 0, 0.22), 0 4px 12px -4px rgba(0, 0, 0, 0.06));
  --ui-dlgc-btn: var(--sb-surface, #fefefe);
  --ui-dlgc-btn-shadow: 0 0 0 0.5px var(--sb-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-dlgc-btn-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 3px 0 rgba(0, 0, 0, 0.07);
  --ui-dlgc-solid: var(--sb-primary, rgba(1, 1, 1, 0.88));
  --ui-dlgc-solid-hover: rgba(0, 0, 0, 0.8);
  --ui-dlgc-on-solid: var(--sb-on-primary, #fcfcfc);
  --ui-dlgc-danger: var(--sb-danger, #c5300b);
  --ui-dlgc-danger-bg: rgba(240, 68, 56, 0.08);
  --ui-dlgc-danger-bg-hover: rgba(240, 68, 56, 0.13);
  --ui-dlgc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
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
.ui-dlgc[hidden] { display: none; }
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
  /* Actions that wrap onto a second line sit 14px apart, so each button (34px and up) has a 48px target without overlap */
  .ui-dlgc__foot { row-gap: 14px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-dlgc, .ui-dlgc__panel, .ui-dlgc[data-leaving], .ui-dlgc[data-leaving] .ui-dlgc__panel { animation-duration: 1ms; }
  .ui-dlgc__spin { animation-duration: 1.6s; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-dlgc {
  --ui-dlgc-scrim: rgba(0, 0, 0, 0.5);
  --ui-dlgc-surface: var(--sb-overlay, var(--sb-surface, #1b1b1e));
  --ui-dlgc-strong: var(--sb-main, #ffffff);
  --ui-dlgc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-dlgc-text: rgba(255, 255, 255, 0.62);
  --ui-dlgc-icon: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-dlgc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-dlgc-wash: rgba(255, 255, 255, 0.06);
  --ui-dlgc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.14)), 0 24px 48px -12px rgba(0, 0, 0, 0.6));
  --ui-dlgc-btn: #232326;
  --ui-dlgc-btn-shadow: 0 0 0 0.5px var(--sb-border, rgba(255, 255, 255, 0.12)), 0 1px 2px rgba(0, 0, 0, 0.4);
  --ui-dlgc-btn-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.18)), 0 1px 3px rgba(0, 0, 0, 0.45);
  --ui-dlgc-solid: var(--sb-primary, rgba(254, 254, 254, 0.9));
  --ui-dlgc-solid-hover: rgba(255, 255, 255, 0.82);
  --ui-dlgc-on-solid: var(--sb-on-primary, #18181a);
  --ui-dlgc-danger: var(--sb-danger, #fd8b78);
  --ui-dlgc-danger-bg: rgba(255, 107, 95, 0.14);
  --ui-dlgc-danger-bg-hover: rgba(255, 107, 95, 0.2);
  --ui-dlgc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
  color-scheme: dark;
}

/* Hover of the dark chip follows its fill – also a brand color from --sb-primary */
@supports (color: color-mix(in srgb, red 50%, transparent)) {
  .ui-dlgc { --ui-dlgc-solid-hover: color-mix(in srgb, var(--ui-dlgc-solid) 91%, transparent); }
}
</style>
