import type { Component } from "vue"

// What the Dropdown Menu's parts share: the item type and the helpers for focus, the top layer and placing

/** An icon from Hugeicons (e.g. `import { Copy01Icon } from "@hugeicons/core-free-icons"`) – drawn inline */
export type HugeIcon = readonly (readonly [
  string,
  { readonly [key: string]: string | number },
])[]

export type DropdownMenuItem = {
  label: string
  /** A second line in a lighter color */
  description?: string
  /** A 16px glyph before the label: a Hugeicons icon object or an icon component (e.g. from @lucide/vue) */
  icon?: HugeIcon | Component
  /** A brand mark (Gmail, Slack …) in place of the icon, in its own colors – a component */
  logo?: Component
  /** Shows a check – the item becomes a choice (true or false; leave it out for a plain action) */
  checked?: boolean
  /** How a choice is announced: one of a set (radio, the default) or on/off on its own (checkbox) */
  type?: "radio" | "checkbox"
  /** Red text and icon, e.g. Delete */
  danger?: boolean
  /** A keyboard shortcut on the right, e.g. "⌥⌘R" – shown only, wire the keys up yourself */
  shortcut?: string
  /** A line above this item, to group the ones after it */
  divider?: boolean
  /** Shown, but can't be picked; the arrow keys skip it */
  disabled?: boolean
  /** The menu stays open after a pick – for checkboxes you tick several of */
  keepOpen?: boolean
  /** More items that open to the side on hover, →, Enter or Space */
  submenu?: DropdownMenuItem[]
  onSelect?: () => void
}

/** Bind these on the trigger with v-bind: they wire up its name, state and the click */
export type DropdownMenuTriggerProps = {
  id: string
  "aria-haspopup": "menu"
  "aria-expanded": boolean
  "aria-controls"?: string
  onClick: (event?: { detail?: number }) => void
}

export const isHugeIcon = (icon: unknown): icon is HugeIcon =>
  Array.isArray(icon) &&
  icon.length > 0 &&
  icon.every((part) => Array.isArray(part) && typeof part[0] === "string")

/** A Hugeicons part's attributes as SVG attributes */
export function svgAttrs(attrs: HugeIcon[number][1]) {
  const out: Record<string, string | number> = {}
  for (const [name, value] of Object.entries(attrs))
    if (name !== "key") out[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = value
  return out
}

/** The rows of one level that can be focused – not separators, not disabled ones, not a submenu's */
export const itemsOf = (menu: Element | null) =>
  menu
    ? [
        ...menu.querySelectorAll<HTMLElement>(
          ':scope > [role^="menuitem"]:not([aria-disabled="true"])'
        ),
      ]
    : []

export function focusRow(row: HTMLElement | null | undefined) {
  if (!row) return
  row.focus({ preventScroll: true })
  row.scrollIntoView?.({ block: "nearest" })
}

/** The trigger: the anchor's first control that isn't inside the menu */
export function triggerOf(anchor: HTMLElement | null, panel: HTMLElement | null) {
  if (!anchor) return null
  const all = anchor.querySelectorAll<HTMLElement>(
    "button, [href], input, [tabindex]"
  )
  for (const el of all) if (!panel?.contains(el)) return el
  return null
}

/** After a pick the menu is gone – the trigger takes the focus back, unless the pick moved it somewhere (a rename field) */
export const refocus = (trigger: HTMLElement | null) =>
  window.setTimeout(() => {
    const at = document.activeElement
    if (trigger?.isConnected && (!at || at === document.body))
      trigger.focus({ preventScroll: true })
  })

/** The top layer, so no overflow cuts it and no z-index fights it */
export function showLayer(el: HTMLElement) {
  if ("showPopover" in el && !el.matches(":popover-open")) el.showPopover()
}
export function hideLayer(el: HTMLElement) {
  if ("hidePopover" in el && el.isConnected && el.matches(":popover-open"))
    el.hidePopover()
}

/** Menus placed once already – a later placing is a move, not an opening */
const placed = new WeakSet<HTMLElement>()

/**
 * Puts a fixed panel next to a rectangle: on the preferred side, or the other one when that has more room; the
 * edge it lines up with switches when it would stick out, and it is pushed inside the window as a last resort.
 * Too tall for the room it gets: it scrolls.
 */
export function place(
  el: HTMLElement,
  r: DOMRect,
  side: "top" | "bottom" | "left" | "right",
  align: "start" | "end",
  gap: number
) {
  const pad = 8
  // The trigger's width, for a menu that should be at least as wide: min-width: var(--ui-dmc-trigger-w)
  el.style.setProperty("--ui-dmc-trigger-w", `${Math.round(r.width)}px`)
  const vw = document.documentElement.clientWidth || window.innerWidth
  const vh = window.innerHeight
  el.style.maxHeight = ""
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
  let top: number
  let left: number
  const vertical = s === "top" || s === "bottom"
  if (room[s] < (vertical ? h : w) && room[flip[s]] > room[s]) s = flip[s]
  if (!vertical && room[s] < w) {
    // No room beside it on a narrow screen: under the row, a little indented
    s = "bottom"
    top = r.bottom - 2
    left = Math.min(Math.max(pad, r.left + 16), vw - pad - w)
    el.style.maxHeight = `${Math.max(120, vh - top - pad)}px`
  } else if (s === "top" || s === "bottom") {
    const fit = Math.min(h, Math.max(120, room[s]))
    top = s === "bottom" ? r.bottom + gap : r.top - gap - fit
    left = a === "start" ? r.left : r.right - w
    if (a === "start" && left + w > vw - pad && r.right - w >= pad) {
      a = "end"
      left = r.right - w
    } else if (a === "end" && left < pad && r.left + w <= vw - pad) {
      a = "start"
      left = r.left
    }
    left = Math.min(Math.max(pad, left), vw - pad - w)
    if (h > fit) el.style.maxHeight = `${fit}px`
  } else {
    left = s === "right" ? r.right + gap : r.left - gap - w
    top = a === "start" ? r.top : r.bottom - h
    if (top + h > vh - pad) top = Math.max(pad, vh - pad - h)
    if (top < pad) top = pad
    if (h > vh - 2 * pad) el.style.maxHeight = `${vh - 2 * pad}px`
  }
  el.style.top = `${Math.round(top)}px`
  el.style.left = `${Math.round(left)}px`
  // A side that flips once it is open (on scroll) moves the menu without playing its entrance again
  if (placed.has(el) && el.dataset.side !== s) el.style.animation = "none"
  placed.add(el)
  el.dataset.side = s
  el.dataset.align = a
}
