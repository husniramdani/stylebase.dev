<script lang="ts">
import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch, type PropType } from "vue"

import { focusRow, hideLayer, itemsOf, place, showLayer } from "./menu"

/** A submenu's panel: in the top layer, beside the item that opened it (or on the other side) */
const SubPanel = defineComponent({
  props: {
    id: { type: String, required: true },
    row: { type: Function as PropType<() => HTMLElement | null>, required: true },
    focus: { type: Boolean, required: true },
    onEnter: { type: Function as PropType<() => void>, required: true },
  },
  setup(props, { slots }) {
    const panel = ref<HTMLDivElement | null>(null)
    let stop: (() => void) | null = null
    const focusFirst = () => {
      if (props.focus)
        focusRow(itemsOf(panel.value?.querySelector(".ui-dmc__list") ?? null)[0])
    }
    onMounted(() => {
      const el = panel.value
      if (!el) return
      showLayer(el)
      const update = () => {
        const r = props.row()?.getBoundingClientRect()
        // Its first item lines up with the item that opened it: the panel's 4px padding sits above it
        if (r)
          place(
            el,
            new DOMRect(r.left - 4, r.top - 4, r.width + 8, r.height + 8),
            "right",
            "start",
            4
          )
      }
      update()
      window.addEventListener("resize", update)
      window.addEventListener("scroll", update, true)
      stop = () => {
        window.removeEventListener("resize", update)
        window.removeEventListener("scroll", update, true)
        hideLayer(el)
      }
      focusFirst()
    })
    watch(() => props.focus, focusFirst, { flush: "post" })
    onBeforeUnmount(() => stop?.())
    return () =>
      h(
        "div",
        {
          ref: panel,
          id: props.id,
          class: "ui-dmc__panel",
          "data-sub": "",
          popover: "manual",
          onPointerenter: () => props.onEnter(),
        },
        slots.default?.()
      )
  },
})
</script>

<script setup lang="ts">
/*
 * One level of the Dropdown Menu: the root, or a submenu. Not used on its own – see DropdownMenu.vue.
 */
import { onBeforeUnmount as beforeUnmount, ref as vref, useId } from "vue"

import { isHugeIcon, svgAttrs, type DropdownMenuItem } from "./menu"

defineOptions({ name: "MenuLevel", inheritAttrs: false })

const props = defineProps<{
  id: string
  items: DropdownMenuItem[]
  empty?: string
  labelledBy?: string
  label?: string
  /** A pick that closes the whole menu */
  onPick: () => void
  /** Escape at the root, Tab anywhere – the trigger takes the focus */
  onClose: (focusBack: boolean | "now") => void
  /** ← or Escape in a submenu: back to the item that opened it */
  onBack?: () => void
}>()

defineSlots<{ empty?: () => unknown }>()

const uid = useId()
const list = vref<HTMLDivElement | null>(null)
const glow = vref<{ top: number; height: number; danger: boolean } | null>(null)
const sub = vref<{ index: number; focus: boolean } | null>(null)
let timer = 0
/** What the timer will do: open the submenu of this index, or -1 to close the open one */
let pending: number | null = null
const typed = { text: "", at: 0 }

beforeUnmount(() => window.clearTimeout(timer))
const stopTimer = () => {
  window.clearTimeout(timer)
  pending = null
}
const later = (fn: () => void, ms: number, what: number) => {
  window.clearTimeout(timer)
  pending = what
  timer = window.setTimeout(() => {
    pending = null
    fn()
  }, ms)
}

const rowAt = (i: number) =>
  list.value?.querySelector<HTMLElement>(`:scope > [data-index="${i}"]`) ?? null
function openSub(index: number, focus: boolean) {
  stopTimer()
  const s = sub.value
  // Already open from a hover: the keyboard steps into it right away
  if (focus && s?.index === index)
    focusRow(
      itemsOf(
        document.getElementById(`${uid}-sub`)?.querySelector(".ui-dmc__list") ?? null
      )[0]
    )
  sub.value = s?.index === index ? (focus ? { index, focus } : s) : { index, focus }
}
function back() {
  const at = sub.value?.index
  sub.value = null
  if (at != null) focusRow(rowAt(at))
}

function activate(i: number, keyboard: boolean) {
  const item = props.items[i]
  if (!item || item.disabled) return
  if (item.submenu) {
    if (!keyboard && sub.value?.index === i && !sub.value.focus) sub.value = null
    else openSub(i, keyboard)
    return
  }
  item.onSelect?.()
  if (!item.keepOpen) props.onPick()
}

// Typing letters jumps to the next item that starts with them
function typeahead(key: string) {
  const now = Date.now()
  typed.text = now - typed.at > 700 ? key : typed.text + key
  typed.at = now
  const q = typed.text.toLowerCase()
  const rows = itemsOf(list.value)
  const at = rows.indexOf(document.activeElement as HTMLElement)
  const from = q.length === 1 ? at + 1 : Math.max(at, 0)
  for (let k = 0; k < rows.length; k++) {
    const row = rows[(from + k) % rows.length]
    if (
      (props.items[Number(row.dataset.index)]?.label ?? "")
        .toLowerCase()
        .startsWith(q)
    )
      return focusRow(row)
  }
}

function onKeydown(e: KeyboardEvent) {
  const rows = itemsOf(list.value)
  const at = rows.indexOf(document.activeElement as HTMLElement)
  const index = at >= 0 ? Number(rows[at].dataset.index) : -1
  const item = index >= 0 ? props.items[index] : undefined
  const stop = () => {
    e.preventDefault()
    e.stopPropagation()
  }
  const go = (i: number) => {
    stop()
    // Moving on from an item closes a submenu the pointer had opened
    if (sub.value) sub.value = null
    if (rows.length) focusRow(rows[(i + rows.length) % rows.length])
  }
  switch (e.key) {
    case "ArrowDown":
      return go(at + 1)
    case "ArrowUp":
      return go(at < 0 ? -1 : at - 1)
    case "Home":
    case "PageUp":
      return go(0)
    case "End":
    case "PageDown":
      return go(-1)
    case "ArrowRight":
      if (item?.submenu) {
        stop()
        openSub(index, true)
      }
      return
    case "ArrowLeft":
      if (props.onBack) {
        stop()
        props.onBack()
      }
      return
    case "Escape":
      stop()
      return props.onBack ? props.onBack() : props.onClose("now")
    case "Enter":
    case " ":
      stop()
      if (e.key === " " && Date.now() - typed.at < 700) return typeahead(" ")
      return activate(index, true)
    case "Tab":
      // The focus goes to the trigger first, so Tab moves on from there
      return props.onClose("now")
    default:
      if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
        stop()
        typeahead(e.key)
      }
  }
}

// The highlight follows the focused row – the pointer focuses the row it is on
function onFocusin(e: FocusEvent) {
  const row = e.target as HTMLElement
  if (row === list.value || row.parentElement !== list.value) return (glow.value = null)
  glow.value = {
    top: row.offsetTop,
    height: row.offsetHeight,
    danger: row.hasAttribute("data-danger"),
  }
}
function onFocusout(e: FocusEvent) {
  const to = e.relatedTarget as HTMLElement | null
  if (!to || to.parentElement !== list.value) glow.value = null
}
function onPointerleave() {
  stopTimer()
  // The pointer left: the highlight goes, the keys start again from the menu
  if (list.value?.contains(document.activeElement) && document.activeElement !== list.value)
    list.value?.focus({ preventScroll: true })
}

function onRowMove(e: PointerEvent, item: DropdownMenuItem, i: number) {
  const row = e.currentTarget as HTMLElement
  if (item.disabled) {
    if (document.activeElement !== list.value) list.value?.focus({ preventScroll: true })
    return
  }
  if (document.activeElement !== row) row.focus({ preventScroll: true })
  // Rest on an item with a submenu to open it; on another item the open one closes after a beat
  if (item.submenu) {
    if (sub.value?.index === i) stopTimer()
    else if (pending !== i) later(() => openSub(i, false), 90, i)
  } else if (!sub.value) stopTimer()
  else if (pending !== -1) later(() => (sub.value = null), 220, -1)
}

const choiceOf = (item: DropdownMenuItem) => item.checked !== undefined && !item.submenu
const roleOf = (item: DropdownMenuItem) =>
  !choiceOf(item) ? "menuitem" : item.type === "checkbox" ? "menuitemcheckbox" : "menuitemradio"
const subItems = () => (sub.value ? props.items[sub.value.index]?.submenu : undefined)
</script>

<template>
  <div
    :id="id"
    ref="list"
    class="ui-dmc__list"
    role="menu"
    aria-orientation="vertical"
    :aria-labelledby="labelledBy"
    :aria-label="label"
    tabindex="-1"
    @keydown="onKeydown"
    @focusin="onFocusin"
    @focusout="onFocusout"
    @pointerleave="onPointerleave"
  >
    <span
      v-if="glow"
      class="ui-dmc__glow"
      aria-hidden="true"
      :data-danger="glow.danger || undefined"
      :style="{ transform: `translateY(${glow.top}px)`, height: `${glow.height}px` }"
    />
    <span v-if="items.length === 0" class="ui-dmc__empty">
      <slot name="empty">{{ empty }}</slot>
    </span>
    <template v-for="(item, i) in items" :key="`${i}-${item.label}`">
      <span v-if="item.divider && i > 0" class="ui-dmc__sep" role="separator" />
      <div
        class="ui-dmc__item"
        :role="roleOf(item)"
        tabindex="-1"
        :data-index="i"
        :aria-checked="choiceOf(item) ? Boolean(item.checked) : undefined"
        :aria-disabled="item.disabled || undefined"
        :aria-haspopup="item.submenu ? 'menu' : undefined"
        :aria-expanded="item.submenu ? sub?.index === i : undefined"
        :aria-controls="item.submenu && sub?.index === i ? `${uid}-sub-list` : undefined"
        :data-danger="item.danger || undefined"
        :data-rich="item.description ? '' : undefined"
        :data-open="sub?.index === i || undefined"
        @pointerdown.prevent
        @pointermove="onRowMove($event, item, i)"
        @click="activate(i, $event.detail === 0)"
      >
        <span
          v-if="item.logo || item.icon"
          class="ui-dmc__icon"
          :data-logo="item.logo ? '' : undefined"
          aria-hidden="true"
        >
          <component :is="item.logo" v-if="item.logo" />
          <svg v-else-if="isHugeIcon(item.icon)" viewBox="0 0 24 24" fill="none" focusable="false">
            <component
              :is="tag"
              v-for="([tag, attrs], k) in item.icon"
              :key="String(attrs.key ?? k)"
              v-bind="svgAttrs(attrs)"
            />
          </svg>
          <component :is="item.icon" v-else />
        </span>
        <span class="ui-dmc__label">
          <span class="ui-dmc__text" :title="item.label">{{ item.label }}</span>
          <span v-if="item.description" class="ui-dmc__desc" :title="item.description">
            {{ item.description }}
          </span>
        </span>
        <kbd v-if="item.shortcut" class="ui-dmc__kbd">{{ item.shortcut }}</kbd>
        <span v-if="item.submenu" class="ui-dmc__more" aria-hidden="true">
          <!-- Icons: Hugeicons Free (MIT, © Hugeicons, hugeicons.com) -->
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M9 6s6 4.42 6 6-6 6-6 6" />
          </svg>
        </span>
        <span v-if="choiceOf(item)" class="ui-dmc__check" aria-hidden="true">
          <svg
            v-if="item.checked"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path class="ui-dmc__tick" d="M5 14 8.5 17.5 19 6.5" pathLength="1" />
          </svg>
        </span>
      </div>
    </template>
  </div>
  <SubPanel
    v-if="sub && subItems()"
    :id="`${uid}-sub`"
    :row="() => rowAt(sub!.index)"
    :focus="sub.focus"
    :on-enter="stopTimer"
  >
    <MenuLevel
      :id="`${uid}-sub-list`"
      :items="subItems()!"
      :label="items[sub.index]?.label"
      :on-pick="onPick"
      :on-close="onClose"
      :on-back="back"
    />
  </SubPanel>
</template>
