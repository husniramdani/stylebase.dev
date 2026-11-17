<script setup lang="ts">
/*
 * Dropdown Menu – clean style.
 * A menu of actions or choices that opens from any trigger: icons, a quiet second line, shortcuts, dividers, red
 * items for what can't be undone, checks for choices (radio or checkbox) and submenus that open to the side. One
 * soft highlight glides to the row under the pointer or the arrow keys; typing a letter jumps to the item. The menu
 * sits in the top layer, so no overflow cuts it, and it flips to whichever side has room.
 * The trigger goes in the #trigger slot. The styles are in the <style> block below, so no extra files are needed.
 */
import { onBeforeUnmount, onMounted, ref, useId, watch, type VNode } from "vue"

import MenuLevel from "./MenuLevel.vue"
import {
  focusRow,
  hideLayer,
  itemsOf,
  place,
  refocus,
  showLayer,
  triggerOf,
  type DropdownMenuItem,
  type DropdownMenuTriggerProps,
} from "./menu"

type Start = "first" | "last" | "menu"

const props = withDefaults(
  defineProps<{
    items: DropdownMenuItem[]
    /** start: the menu's left edge on the trigger's · end: the right edges line up */
    align?: "start" | "end"
    /** Where it opens; it flips when there is no room */
    side?: "bottom" | "top"
    /** A small heading above the items – it also names the menu */
    title?: string
    /** Makes it controlled – bind it with v-model:open */
    open?: boolean
    defaultOpen?: boolean
    /** Classes on the menu panel itself (class goes on the wrapper around trigger and menu) */
    menuClass?: string
    /** The menu's width – by default it fits its items (at least 168px) */
    width?: number | string
    /** Shown when there are no items. Or the #empty slot */
    empty?: string
    /** Names the menu when there is no title */
    ariaLabel?: string
  }>(),
  {
    align: "start",
    side: "bottom",
    title: undefined,
    open: undefined,
    defaultOpen: false,
    menuClass: undefined,
    width: undefined,
    empty: "Nothing here yet",
    ariaLabel: undefined,
  }
)

const emit = defineEmits<{ "update:open": [open: boolean] }>()

const slots = defineSlots<{
  /** Draws the trigger – bind triggerProps on it with v-bind, or call toggle yourself */
  trigger?: (props: {
    open: boolean
    toggle: (event?: { detail?: number }) => void
    triggerProps: DropdownMenuTriggerProps
  }) => VNode[]
  /** Anything above the items, e.g. who is signed in */
  header?: () => VNode[]
  empty?: () => VNode[]
}>()

const uid = useId()
const triggerId = `${uid}-trigger`
const menuId = `${uid}-menu`
const titleId = `${uid}-title`

const own = ref(props.defaultOpen)
const isOpen = () => props.open ?? own.value
const anchor = ref<HTMLSpanElement | null>(null)
const panel = ref<HTMLDivElement | null>(null)
// Where the focus goes when it opens; open from the start (a demo, a restored view) leaves the focus alone
let start: Start = "first"
let wasClosed = !isOpen()
let labelId: string | undefined = triggerId
const list = () => (Array.isArray(props.items) ? props.items.filter(Boolean) : [])

function setOpen(next: boolean) {
  if (next === isOpen()) return
  if (props.open === undefined) own.value = next
  emit("update:open", next)
}
const trig = () => triggerOf(anchor.value, panel.value)
/** focusBack: after the pick (unless the pick moved the focus) · "now": Escape and Tab – Tab then moves on from the trigger */
function close(focusBack: boolean | "now") {
  if (focusBack === "now") trig()?.focus({ preventScroll: true })
  setOpen(false)
  if (focusBack === true) refocus(trig())
}
function toggle(event?: { detail?: number }) {
  // A pointer click opens it with the focus on the menu itself; Enter, Space or a call from code on the first item
  start = event?.detail ? "menu" : "first"
  setOpen(!isOpen())
}

// A trigger that doesn't bind triggerProps still gets a name to point at and says it opens a menu
onMounted(() => {
  const t = trig()
  if (!t) return
  if (!t.id) t.id = triggerId
  if (!t.hasAttribute("aria-haspopup")) t.setAttribute("aria-haspopup", "menu")
  labelId = t.id
})

/** Runs after mount and after each change of the source, with the cleanup the last run returned – like React's useEffect */
function effect<T>(source: () => T, run: (value: T) => (() => void) | void) {
  let stop: (() => void) | void
  const go = () => {
    stop?.()
    stop = run(source())
  }
  onMounted(go)
  watch(source, go, { flush: "post" })
  onBeforeUnmount(() => stop?.())
}

// Into the top layer and next to the trigger, before paint; it follows on scroll and resize
effect(
  () => [isOpen(), props.side, props.align] as const,
  ([open, side, align]) => {
    const el = panel.value
    if (!open || !el) return
    showLayer(el)
    const update = () =>
      anchor.value && place(el, anchor.value.getBoundingClientRect(), side, align, 6)
    update()
    window.addEventListener("resize", update)
    window.addEventListener("scroll", update, true)
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update)
    ro?.observe(el)
    return () => {
      window.removeEventListener("resize", update)
      window.removeEventListener("scroll", update, true)
      ro?.disconnect()
      hideLayer(el)
    }
  }
)

// The focus moves in: onto the checked item (or the first, or the last after ↑), or onto the menu after a click.
// A press anywhere else closes it, without taking the focus back.
effect(isOpen, (open) => {
  if (!open) {
    wasClosed = true
    return
  }
  const menu = panel.value?.querySelector<HTMLElement>(":scope > .ui-dmc__list")
  if (menu && wasClosed) {
    if (start === "menu") menu.focus({ preventScroll: true })
    else {
      const rows = itemsOf(menu)
      const checked = rows.find((r) => r.getAttribute("aria-checked") === "true")
      focusRow((start === "last" ? rows[rows.length - 1] : (checked ?? rows[0])) ?? menu)
    }
  }
  const down = (e: PointerEvent) => {
    if (!anchor.value?.contains(e.target as Node)) close(false)
  }
  document.addEventListener("pointerdown", down, true)
  return () => document.removeEventListener("pointerdown", down, true)
})

// ↓ or ↑ on the closed trigger opens it, like Enter and Space do
function onKeydown(e: KeyboardEvent) {
  if (
    isOpen() ||
    (e.key !== "ArrowDown" && e.key !== "ArrowUp") ||
    panel.value?.contains(e.target as Node)
  )
    return
  e.preventDefault()
  start = e.key === "ArrowUp" ? "last" : "first"
  setOpen(true)
}
// Tabbing away from the trigger and its menu closes it
function onFocusout(e: FocusEvent) {
  const to = e.relatedTarget as Node | null
  if (isOpen() && to && !anchor.value?.contains(to)) close(false)
}

const triggerProps = (): DropdownMenuTriggerProps => ({
  id: triggerId,
  "aria-haspopup": "menu",
  "aria-expanded": isOpen(),
  "aria-controls": isOpen() ? menuId : undefined,
  onClick: toggle,
})
const px = (v: number | string) => (typeof v === "number" ? `${v}px` : v)
</script>

<template>
  <span ref="anchor" class="ui-dmc" @keydown="onKeydown" @focusout="onFocusout">
    <slot name="trigger" v-bind="{ open: isOpen(), toggle, triggerProps: triggerProps() }" />
    <div
      v-if="isOpen()"
      ref="panel"
      :class="['ui-dmc__panel', menuClass]"
      popover="manual"
      :data-side="side"
      :data-align="align"
      :style="width != null ? { width: px(width), maxWidth: 'calc(100vw - 16px)' } : undefined"
    >
      <slot name="header" />
      <span v-if="title" :id="titleId" class="ui-dmc__title">{{ title }}</span>
      <MenuLevel
        :id="menuId"
        :items="list()"
        :empty="empty"
        :labelled-by="title ? titleId : ariaLabel ? undefined : labelId"
        :label="title ? undefined : ariaLabel"
        :on-pick="() => close(true)"
        :on-close="close"
      >
        <template v-if="slots.empty" #empty><slot name="empty" /></template>
      </MenuLevel>
    </div>
  </span>
</template>

<style>
/* Colors and motion as variables – override them on .ui-dmc (see Theming in the docs) */
.ui-dmc {
  --ui-dmc-surface: var(--sb-overlay, var(--sb-surface, #ffffff));
  --ui-dmc-ink: var(--sb-ink, rgba(0, 0, 0, 0.88));
  --ui-dmc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-dmc-icon: var(--sb-muted, rgba(0, 0, 0, 0.45));
  --ui-dmc-faint: var(--sb-placeholder, rgba(0, 0, 0, 0.27));
  --ui-dmc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-dmc-glow: rgba(0, 0, 0, 0.035);
  --ui-dmc-danger: var(--sb-red, #f04438);
  --ui-dmc-danger-glow: color-mix(in srgb, var(--sb-red, #f04438) 8%, transparent);
  --ui-dmc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 12px 32px -8px rgba(0, 0, 0, 0.16));
  --ui-dmc-focus: var(--sb-focus, rgba(0, 96, 226, 0.7));
  --ui-dmc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  --ui-dmc-radius: calc(var(--sb-radius-lg, 10px) + 2px);
  --ui-dmc-row-radius: calc(var(--sb-radius-sm, 5px) + 3px);

  position: relative;
  display: inline-flex;
  min-width: 0;
}

/* The menu: a white card in the top layer, a 0.5px edge and a soft drop */
.ui-dmc__panel {
  position: fixed;
  inset: auto;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 168px;
  /* Fits its content up to 320px – long items shorten with … (full text on hover) instead of stretching it; the width prop lifts the cap */
  max-width: min(320px, calc(100vw - 16px));
  max-height: calc(100vh - 16px);
  margin: 0;
  padding: 4px;
  border: 0;
  border-radius: var(--ui-dmc-radius);
  background: var(--ui-dmc-surface);
  box-shadow: var(--ui-dmc-shadow);
  color: var(--ui-dmc-ink);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  text-align: start;
  overflow: visible;
  -webkit-font-smoothing: antialiased;
  transform-origin: top left;
  animation: ui-dmc-in 220ms var(--ui-dmc-ease) both;
}
.ui-dmc__panel::backdrop { display: none; }
.ui-dmc__panel[data-align="end"] { transform-origin: top right; }
.ui-dmc__panel[data-side="top"] { transform-origin: bottom left; animation-name: ui-dmc-in-up; }
.ui-dmc__panel[data-side="top"][data-align="end"] { transform-origin: bottom right; }
.ui-dmc__panel[data-side="right"] { transform-origin: top left; animation-name: ui-dmc-in-side; animation-duration: 160ms; }
.ui-dmc__panel[data-side="left"] { transform-origin: top right; animation-name: ui-dmc-in-side; animation-duration: 160ms; }

.ui-dmc__title { display: block; flex: none; padding: 6px 10px 4px; font-size: 12px; line-height: 16px; font-weight: 500; color: var(--ui-dmc-faint); }

/* The rows; a long menu scrolls inside the card */
.ui-dmc__list {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 1px;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.ui-dmc__list:focus { outline: none; }

/* One soft highlight that glides between the rows */
.ui-dmc__glow {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  border-radius: var(--ui-dmc-row-radius);
  background: var(--ui-dmc-glow);
  pointer-events: none;
  transition: transform 180ms var(--ui-dmc-ease), height 180ms var(--ui-dmc-ease), background-color 120ms ease;
}
.ui-dmc__glow[data-danger] { background: var(--ui-dmc-danger-glow); }

.ui-dmc__item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  box-sizing: border-box;
  min-width: 0;
  min-height: 32px;
  padding: 0 10px;
  border-radius: var(--ui-dmc-row-radius);
  color: var(--ui-dmc-text);
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: color 120ms ease;
}
.ui-dmc__item[data-rich] { min-height: 44px; padding: 6px 10px; }
.ui-dmc__item:focus { outline: none; color: var(--ui-dmc-ink); }
.ui-dmc__item:focus-visible { outline: 2px solid var(--ui-dmc-focus); outline-offset: -2px; }
/* The item whose submenu is open keeps a highlight while the focus is in the submenu */
.ui-dmc__item[data-open] { color: var(--ui-dmc-ink); }
.ui-dmc__item[data-open]:not(:focus) { background: var(--ui-dmc-glow); }
.ui-dmc__item[aria-checked="true"] { color: var(--ui-dmc-ink); font-weight: 500; }
.ui-dmc__item[data-danger], .ui-dmc__item[data-danger]:focus { color: var(--ui-dmc-danger); }
.ui-dmc__item[aria-disabled="true"] { color: var(--ui-dmc-faint); cursor: default; }

.ui-dmc__icon { display: grid; flex: none; place-items: center; width: 16px; height: 16px; color: var(--ui-dmc-icon); transition: color 120ms ease; }
.ui-dmc__icon > svg { display: block; width: 15px; height: 15px; }
.ui-dmc__icon[data-logo] > svg, .ui-dmc__icon[data-logo] > img { width: 14px; height: 14px; }
.ui-dmc__item:focus .ui-dmc__icon:not([data-logo]), .ui-dmc__item[data-open] .ui-dmc__icon:not([data-logo]) { color: var(--ui-dmc-ink); }
.ui-dmc__item[data-danger] .ui-dmc__icon { color: var(--ui-dmc-danger); }
.ui-dmc__item[aria-disabled="true"] .ui-dmc__icon { opacity: 0.5; color: var(--ui-dmc-icon); }

/* Long names stay on one line – the full name on hover */
.ui-dmc__label { display: grid; flex: 1; gap: 1px; min-width: 0; }
.ui-dmc__text, .ui-dmc__desc { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-dmc__desc { font-size: 12px; line-height: 16px; font-weight: 400; color: var(--ui-dmc-faint); }

.ui-dmc__kbd { flex: none; padding-left: 16px; font: inherit; font-size: 12px; font-weight: 400; letter-spacing: 0.04em; color: var(--ui-dmc-faint); }
.ui-dmc__more, .ui-dmc__check { display: grid; flex: none; place-items: center; width: 14px; height: 14px; }
.ui-dmc__more { color: var(--ui-dmc-faint); }
.ui-dmc__check { color: var(--ui-dmc-ink); }
.ui-dmc__more > svg, .ui-dmc__check > svg { display: block; width: 14px; height: 14px; }
.ui-dmc__tick { stroke-dasharray: 1; animation: ui-dmc-draw 280ms 40ms var(--ui-dmc-ease) both; }

.ui-dmc__sep { display: block; height: 1px; margin: 4px 6px; background: var(--ui-dmc-line); }
.ui-dmc__empty { display: block; padding: 6px 8px; color: var(--ui-dmc-faint); }

@keyframes ui-dmc-in { from { opacity: 0; transform: scale(0.96) translateY(-4px); } }
@keyframes ui-dmc-in-up { from { opacity: 0; transform: scale(0.96) translateY(4px); } }
@keyframes ui-dmc-in-side { from { opacity: 0; transform: scale(0.98); } }
@keyframes ui-dmc-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }

/* Touch screens: rows a finger can hit */
@media (pointer: coarse) {
  .ui-dmc__item { min-height: 40px; }
  .ui-dmc__item[data-rich] { min-height: 48px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-dmc__panel, .ui-dmc__tick { animation-duration: 1ms; }
  .ui-dmc__glow, .ui-dmc__item, .ui-dmc__icon { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-dmc {
  --ui-dmc-surface: var(--sb-overlay, var(--sb-surface, #1b1b1e));
  --ui-dmc-ink: var(--sb-ink, rgba(255, 255, 255, 0.9));
  --ui-dmc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-dmc-icon: var(--sb-muted, rgba(255, 255, 255, 0.45));
  --ui-dmc-faint: var(--sb-placeholder, rgba(255, 255, 255, 0.28));
  --ui-dmc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-dmc-glow: rgba(255, 255, 255, 0.06);
  --ui-dmc-danger: var(--sb-red, #ff6b5f);
  --ui-dmc-danger-glow: color-mix(in srgb, var(--sb-red, #ff6b5f) 14%, transparent);
  --ui-dmc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.14)), 0 12px 32px -8px rgba(0, 0, 0, 0.6));
  --ui-dmc-focus: var(--sb-focus, rgba(77, 141, 255, 0.8));
  color-scheme: dark;
}
</style>
