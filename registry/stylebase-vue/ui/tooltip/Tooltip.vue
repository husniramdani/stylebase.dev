<script lang="ts">
/*
 * Tooltip – a single self-contained component, clean style.
 * A small dark label for one control: it shows on hover after a short wait and at once under keyboard focus, and goes
 * on Escape, when the pointer leaves, on blur and on a click. Once one is open, its neighbours show at once (the
 * skip-delay window), so you can run along a toolbar and read every name. It lives in the top layer, so no card's
 * overflow cuts it, and flips to stay on screen. An optional shortcut sits inside it (⌘K). Never interactive content.
 * The trigger is the one element in the default slot. The styles are in the <style> block below, so no extra files
 * are needed.
 */
import {
  Comment,
  Fragment,
  Text,
  cloneVNode,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
  type ComponentPublicInstance,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue"

type Side = "top" | "bottom" | "left" | "right"
type Align = "start" | "center" | "end"

/** A neighbour that opens within this many ms of the last one closing shows at once */
const SKIP = 300
/** The pointer may cross the gap onto the label without it closing (so it can be read under a magnifier) */
const GRACE = 120

/** Only one label at a time on the page – and the skip-delay window that makes neighbours show at once */
const group: { current: { close: () => void } | null; warmUntil: number } = {
  current: null,
  warmUntil: 0,
}

export default defineComponent({
  name: "Tooltip",
  inheritAttrs: false,
  props: {
    /** The label – a few words; it wraps at about 240px. Or the #content slot. Empty: only the trigger is rendered */
    content: { type: String, default: undefined },
    /** A keyboard shortcut shown after the label, e.g. "⌘K" */
    shortcut: { type: String, default: undefined },
    /** Where it shows; it flips to the other side when there is no room */
    side: { type: String as PropType<Side>, default: "top" },
    /** Which edges line up: start · center · end (start is the left, or the right in RTL) */
    align: { type: String as PropType<Align>, default: "center" },
    /** Gap to the trigger in px */
    offset: { type: Number, default: 6 },
    /** How long the pointer rests on the trigger before it shows, in ms – keyboard focus shows it at once */
    delay: { type: Number, default: 500 },
    /** Never shows it, e.g. when a label is not cut off */
    disabled: { type: Boolean, default: false },
    /** Controls it from outside (with v-model:open); leave it unbound and it opens on its own */
    open: { type: Boolean, default: undefined },
  },
  emits: {
    "update:open": (open: boolean) => typeof open === "boolean",
  },
  slots: Object as SlotsType<{
    /** Exactly one element that takes focus – a button, a link, an Icon Button */
    default?: () => VNode[]
    /** The label, when it is more than text */
    content?: () => VNode[]
  }>,
  setup(props, { slots, emit, attrs }) {
    const uid = useId()
    const tipId = `${uid}-tip`
    const keysId = `${uid}-keys`
    let trigger: HTMLElement | null = null
    const tip = ref<HTMLSpanElement | null>(null)
    let timer = 0
    // After a click or Escape it stays closed until the pointer leaves or the focus goes
    let blocked = false
    const shown = ref(false)
    const instant = ref(false)
    const quiet = ref(false)
    const empty = () => !props.content && !slots.content
    const isOpen = () =>
      !props.disabled && !empty() && (props.open ?? shown.value)

    const change = (v: boolean) => {
      window.clearTimeout(timer)
      if (props.open === undefined) shown.value = v
      if (v !== isOpen()) emit("update:open", v)
    }
    const me = { close: () => change(false) }

    const show = (now: boolean) => {
      window.clearTimeout(timer)
      const el = trigger
      if (
        props.disabled ||
        empty() ||
        blocked ||
        !el ||
        el.getAttribute("aria-expanded") === "true"
      )
        return
      // A neighbour is open, or one just closed: no wait and no fade
      const warm =
        (group.current && group.current !== me) || Date.now() < group.warmUntil
      if (now || warm) {
        instant.value = !!warm
        change(true)
      } else {
        timer = window.setTimeout(
          () => {
            instant.value = false
            change(true)
          },
          Math.max(0, props.delay)
        )
      }
    }
    const hide = (later = false) => {
      window.clearTimeout(timer)
      if (later) timer = window.setTimeout(() => change(false), GRACE)
      else change(false)
    }

    // One at a time: opening this one closes the other; closing opens the skip-delay window.
    // Escape closes it first – caught early, so a dialog around it stays open.
    effect(isOpen, (on) => {
      if (!on) return
      if (group.current && group.current !== me) group.current.close()
      group.current = me
      // When the label just repeats the trigger's own name, screen readers only get the shortcut from it
      const name = (
        trigger?.getAttribute("aria-label") ||
        trigger?.textContent ||
        ""
      ).trim()
      quiet.value =
        typeof props.content === "string" && props.content.trim() === name
      const key = (e: KeyboardEvent) => {
        if (e.key !== "Escape" || e.defaultPrevented) return
        e.preventDefault()
        e.stopPropagation()
        blocked = true
        change(false)
      }
      window.addEventListener("keydown", key, true)
      return () => {
        window.removeEventListener("keydown", key, true)
        if (group.current === me) {
          group.current = null
          group.warmUntil = Date.now() + SKIP
        }
      }
    })

    // Into the top layer next to the trigger before paint; it follows on scroll and resize
    effect(
      () => [isOpen(), props.side, props.align, props.offset] as const,
      ([on, side, align, offset]) => {
        const el = tip.value
        if (!on || !el) return
        showLayer(el)
        const update = () => {
          if (trigger) place(el, trigger, side, align, offset)
        }
        update()
        window.addEventListener("resize", update)
        window.addEventListener("scroll", update, true)
        const ro =
          typeof ResizeObserver === "undefined"
            ? null
            : new ResizeObserver(update)
        ro?.observe(el)
        return () => {
          window.removeEventListener("resize", update)
          window.removeEventListener("scroll", update, true)
          ro?.disconnect()
          hideLayer(el)
        }
      }
    )

    onBeforeUnmount(() => window.clearTimeout(timer))

    // The trigger's own handlers run first (Vue merges them before these); preventDefault in one leaves the event alone
    const mine =
      <E extends Event>(fn: (e: E) => void) =>
      (e: E) => {
        if (!e.defaultPrevented) fn(e)
      }
    const handlers = {
      // Touch has no hover: a tap never opens it (the label must not live only in a tooltip)
      onPointerenter: mine((e: PointerEvent) => {
        if (e.pointerType !== "touch") show(false)
      }),
      onPointerleave: mine((e: PointerEvent) => {
        blocked = false
        if (e.pointerType !== "touch") hide(true)
      }),
      onPointerdown: mine(() => {
        blocked = true
        hide()
      }),
      onClick: mine(() => {
        blocked = true
        hide()
      }),
      // Keyboard focus shows it at once; a click's focus does not
      onFocus: mine((e: FocusEvent) => {
        let focusVisible = true
        try {
          focusVisible = (e.currentTarget as HTMLElement).matches(
            ":focus-visible"
          )
        } catch {
          // No :focus-visible support: treat it as keyboard focus
        }
        if (focusVisible) show(true)
      }),
      onBlur: mine(() => {
        blocked = false
        hide()
      }),
    }
    // The child's own ref still gets its element or component – this one only reads the element
    const setTrigger = (r: unknown) => {
      trigger =
        r instanceof Element
          ? (r as HTMLElement)
          : ((r as ComponentPublicInstance | null)?.$el ?? null)
    }

    return () => {
      const nodes = visible(slots.default?.())
      const child = nodes[0]
      if (!child || child.type === Text) return nodes
      const open = isOpen()
      const own = (child.props ?? {}) as Record<string, unknown>
      const describedBy =
        [
          own["aria-describedby"],
          open && (quiet.value ? (props.shortcut ? keysId : null) : tipId),
        ]
          .filter(Boolean)
          .join(" ") || undefined
      const trig = cloneVNode(
        child,
        { ref: setTrigger, "aria-describedby": describedBy, ...handlers },
        true
      )
      return [
        trig,
        open
          ? h(
              "span",
              {
                ...attrs,
                ref: tip,
                id: tipId,
                role: "tooltip",
                class: ["ui-tipc", attrs.class],
                popover: "manual",
                "data-side": props.side,
                "data-instant": instant.value || undefined,
                // The pointer can rest on the label itself; leaving it closes it
                onPointerenter: () => window.clearTimeout(timer),
                onPointerleave: () => hide(true),
              },
              [
                h(
                  "span",
                  { class: "ui-tipc__text", dir: "auto" },
                  slots.content ? slots.content() : props.content
                ),
                props.shortcut
                  ? h(
                      "kbd",
                      { class: "ui-tipc__keys", id: keysId },
                      props.shortcut
                    )
                  : null,
              ]
            )
          : null,
      ]
    }
  },
})

/* ---------- Helpers ---------- */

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

/** The slot's nodes without comments, blank text and wrapping fragments – what actually shows */
function visible(nodes: VNode[] | undefined): VNode[] {
  return (nodes ?? []).flatMap((node) => {
    if (node.type === Comment) return []
    if (node.type === Fragment) return visible(node.children as VNode[])
    if (node.type === Text && !String(node.children).trim()) return []
    return [node]
  })
}

/** The top layer, so no overflow cuts it and no z-index fights it */
function showLayer(el: HTMLElement) {
  if ("showPopover" in el && !el.matches(":popover-open")) el.showPopover()
}
function hideLayer(el: HTMLElement) {
  if ("hidePopover" in el && el.isConnected && el.matches(":popover-open"))
    el.hidePopover()
}

/**
 * Puts the fixed label next to the trigger: on the preferred side, or the other one when that has more room (beside it
 * with no room either way: above or under it); the edge it lines up with switches when it would stick out, and it is
 * pushed inside the window as a last resort
 */
function place(
  el: HTMLElement,
  trigger: HTMLElement,
  side: Side,
  align: Align,
  gap: number
) {
  const pad = 8
  const r = trigger.getBoundingClientRect()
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
  if (
    room[s] < (s === "top" || s === "bottom" ? h : w) &&
    room[flip[s]] > room[s]
  )
    s = flip[s]
  if ((s === "left" || s === "right") && room[s] < w)
    s = room.top >= h || room.top >= room.bottom ? "top" : "bottom"
  // start and end follow the reading direction above and below
  const rtl = getComputedStyle(trigger).direction === "rtl"
  const a =
    (s === "top" || s === "bottom") && rtl && align !== "center"
      ? align === "start"
        ? "end"
        : "start"
      : align
  let top: number
  let left: number
  if (s === "top" || s === "bottom") {
    top = s === "bottom" ? r.bottom + gap : r.top - gap - h
    left =
      a === "start"
        ? r.left
        : a === "end"
          ? r.right - w
          : r.left + r.width / 2 - w / 2
    left = Math.min(Math.max(pad, left), vw - pad - w)
  } else {
    left = s === "right" ? r.right + gap : r.left - gap - w
    top =
      a === "start"
        ? r.top
        : a === "end"
          ? r.bottom - h
          : r.top + r.height / 2 - h / 2
    top = Math.min(Math.max(pad, top), Math.max(pad, vh - pad - h))
  }
  el.style.top = `${Math.round(top)}px`
  el.style.left = `${Math.round(left)}px`
  el.dataset.side = s
}
</script>

<style>
/* Colors and motion as variables – override them on .ui-tipc (see Theming in the docs) */
.ui-tipc {
  --ui-tipc-bg: rgba(24, 24, 27, 0.92);
  --ui-tipc-ink: #fcfcfc;
  --ui-tipc-muted: rgba(255, 255, 255, 0.6);
  --ui-tipc-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.24);
  --ui-tipc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));

  /* A small dark label in the top layer – it fits its text and wraps at 240px */
  position: fixed;
  inset: auto;
  z-index: 1001;
  display: flex;
  align-items: baseline;
  gap: 6px;
  box-sizing: border-box;
  width: max-content;
  max-width: min(240px, calc(100vw - 16px));
  margin: 0;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--sb-radius, 6px);
  background: var(--ui-tipc-bg);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  box-shadow: var(--ui-tipc-shadow);
  color: var(--ui-tipc-ink);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  text-align: start;
  white-space: normal;
  overflow: visible;
  -webkit-font-smoothing: antialiased;
  animation: ui-tipc-in 140ms var(--ui-tipc-ease) both;
}
.ui-tipc::backdrop { display: none; }
.ui-tipc__text { min-width: 0; overflow-wrap: anywhere; }
/* The shortcut: quieter, never broken across lines */
.ui-tipc__keys {
  flex: none;
  margin: 0;
  font: inherit;
  font-feature-settings: "tnum";
  letter-spacing: 0.02em;
  color: var(--ui-tipc-muted);
  white-space: nowrap;
}

/* It drifts in 2px from the trigger's side; a neighbour in the skip-delay window shows at once */
.ui-tipc[data-side="bottom"] { animation-name: ui-tipc-in-down; }
.ui-tipc[data-side="left"] { animation-name: ui-tipc-in-left; }
.ui-tipc[data-side="right"] { animation-name: ui-tipc-in-right; }
.ui-tipc[data-instant] { animation: none; }
@keyframes ui-tipc-in { from { opacity: 0; transform: translateY(2px); } }
@keyframes ui-tipc-in-down { from { opacity: 0; transform: translateY(-2px); } }
@keyframes ui-tipc-in-left { from { opacity: 0; transform: translateX(2px); } }
@keyframes ui-tipc-in-right { from { opacity: 0; transform: translateX(-2px); } }

/* Touch screens (a tablet with a mouse or pen): a little larger type */
@media (pointer: coarse) {
  .ui-tipc { padding: 5px 9px; font-size: 13px; line-height: 18px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-tipc { animation: none; }
}

/* Dark mode: a light label – follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-tipc {
  --ui-tipc-bg: rgba(250, 250, 250, 0.94);
  --ui-tipc-ink: #111113;
  --ui-tipc-muted: rgba(0, 0, 0, 0.5);
  --ui-tipc-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.6);
  color-scheme: dark;
}
</style>
