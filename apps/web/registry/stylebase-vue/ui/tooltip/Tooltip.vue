<script lang="ts">
/*
 * Tooltip – a single self-contained component, clean style.
 * A small dark label for one control: it shows on hover after a short wait and at once under keyboard focus, and goes
 * on Escape, when the pointer leaves, on blur and on a click. Once one is open, its neighbours show at once (the
 * skip-delay window), so you can run along a toolbar and read every name. It lives in the top layer, so no card's
 * overflow cuts it, and flips to stay on screen. An optional shortcut sits inside it (⌘K). Never interactive content.
 * UI SDK's tooltip runs it: the timing, the one-at-a-time group, the placing and the closing.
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
  ref,
  watch,
  type ComponentPublicInstance,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue"
import {
  Tooltip as Root,
  TooltipContent,
  TooltipTrigger,
} from "@ui-sdk/vue/tooltip"

type Side = "top" | "bottom" | "left" | "right"
type Align = "start" | "center" | "end"
/** The side it lands on, and the edge UI SDK lines up (start and end swapped in RTL above and below) */
type Fit = { side: Side; align: Align }

/** The pointer may cross the gap onto the label without it closing (so it can be read under a magnifier) */
const GRACE = 120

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
    let trigger: HTMLElement | null = null
    const tip = ref<HTMLElement | null>(null)
    // The child called preventDefault when the pointer came in: this time the pointer doesn't open it
    let kept = false
    const shown = ref(false)
    const empty = () => !props.content && !slots.content
    const isOpen = () =>
      !props.disabled && !empty() && (props.open ?? shown.value)

    function onOpenChange(
      next: boolean,
      details: { reason: string; cancel: () => void }
    ) {
      if (next && details.reason === "trigger-hover" && kept)
        return details.cancel()
      // A press elsewhere leaves it alone, as before: the focus or the pointer leaving closes it
      if (!next && details.reason === "outside-press") return details.cancel()
      const was = isOpen()
      if (props.open === undefined) shown.value = next
      if (next !== was) emit("update:open", next)
    }

    // The side it lands on, chosen as before; UI SDK places it there
    const fit = ref<Fit>({ side: props.side, align: props.align })
    // Read on every check, so it follows the trigger as it moves. Shifted so the label lands on whole pixels, as before
    const at = {
      getBoundingClientRect: () => {
        const r = trigger?.getBoundingClientRect() ?? new DOMRect()
        const { side, align } = fit.value
        return tip.value ? onPixels(r, tip.value, side, align, props.offset) : r
      },
    }
    const refit = () => {
      const el = tip.value
      if (!el || !trigger) return
      const next = fitOf(el, trigger, props.side, props.align, props.offset)
      const f = fit.value
      if (f.side !== next.side || f.align !== next.align) fit.value = next
    }
    let off: (() => void) | null = null
    watch(
      () => [isOpen(), tip.value, props.side, props.align, props.offset],
      () => {
        off?.()
        off = null
        if (!isOpen() || !tip.value) return
        refit()
        window.addEventListener("resize", refit)
        window.addEventListener("scroll", refit, true)
        // and when its own size changes, such as once the font has loaded
        const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(refit)
        ro?.observe(tip.value)
        off = () => {
          window.removeEventListener("resize", refit)
          window.removeEventListener("scroll", refit, true)
          ro?.disconnect()
        }
      },
      { flush: "post", immediate: true }
    )
    onBeforeUnmount(() => off?.())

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
      if (!child || child.type === Text || empty()) return nodes
      const own = (child.props ?? {}) as Record<string, unknown>
      const open = isOpen()
      return h(
        Root,
        {
          open,
          disabled: props.disabled,
          delay: Math.max(0, props.delay),
          closeDelay: GRACE,
          type: "description",
          onOpenChange,
        },
        () => [
          h(TooltipTrigger, null, {
            render: ({
              props: part,
              state,
            }: {
              props: Record<string, unknown>
              state: { open: boolean }
            }) => {
              const tipId = part["aria-describedby"] as string | undefined
              // When the label just repeats the trigger's own name, screen readers only get the shortcut from it
              const name = (
                trigger?.getAttribute("aria-label") ||
                trigger?.textContent ||
                ""
              ).trim()
              const quiet =
                typeof props.content === "string" &&
                props.content.trim() === name
              const mine = state.open
                ? quiet
                  ? props.shortcut && tipId && `${tipId}-keys`
                  : tipId
                : null
              const partRef = part.ref as ((el: unknown) => void) | undefined
              return cloneVNode(
                child,
                {
                  ...handlers(part, (e) => {
                    // The child's say on the pointer coming in, for onOpenChange
                    if (e.type === "pointerenter") kept = e.defaultPrevented
                  }),
                  ref: (r: unknown) => {
                    setTrigger(r)
                    partRef?.(
                      r instanceof Element
                        ? r
                        : ((r as ComponentPublicInstance | null)?.$el ?? null)
                    )
                  },
                  "aria-describedby":
                    [own["aria-describedby"], mine].filter(Boolean).join(" ") ||
                    undefined,
                },
                true
              )
            },
          }),
          h(
            TooltipContent,
            {
              anchor: at,
              side: fit.value.side,
              align: props.align,
              sideOffset: props.offset,
            },
            {
              render: ({
                props: part,
                state,
              }: {
                props: Record<string, unknown>
                state: { open: boolean; instant: boolean }
              }) => {
                const partRef = part.ref as ((el: unknown) => void) | undefined
                if (!state.open) return h("span", { ...part, hidden: true })
                return h(
                  "span",
                  {
                    ...attrs,
                    ...part,
                    ref: (el: unknown) => {
                      tip.value = el as HTMLElement | null
                      partRef?.(el)
                    },
                    class: ["ui-tipc", attrs.class],
                    "data-instant": state.instant || undefined,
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
                          { class: "ui-tipc__keys", id: `${part.id}-keys` },
                          props.shortcut
                        )
                      : null,
                  ]
                )
              },
            }
          ),
        ]
      )
    }
  },
})

/* ---------- Helpers ---------- */

/**
 * UI SDK's event handlers, after the child's (Vue merges the child's first): when the child calls preventDefault, the
 * tooltip leaves the event alone. The button type stays the child's own.
 */
function handlers(part: Record<string, unknown>, seen: (e: Event) => void) {
  const out: Record<string, unknown> = {}
  for (const [key, fn] of Object.entries(part)) {
    if (!/^on[A-Z]/.test(key) || typeof fn !== "function") continue
    out[key] = (e: Event) => {
      seen(e)
      if (!e.defaultPrevented) (fn as (e: Event) => void)(e)
    }
  }
  return out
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

/**
 * The side it lands on: the preferred one, or the other one when that has more room (beside it with no room either
 * way: above or under it)
 */
function fitOf(
  el: HTMLElement,
  trigger: HTMLElement,
  side: "top" | "bottom" | "left" | "right",
  align: "start" | "center" | "end",
  gap: number
): Fit {
  const pad = 8
  const r = trigger.getBoundingClientRect()
  const vw = document.documentElement.clientWidth || window.innerWidth
  const vh = window.innerHeight
  const ow = el.offsetWidth
  const oh = el.offsetHeight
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
    room[s] < (s === "top" || s === "bottom" ? oh : ow) &&
    room[flip[s]] > room[s]
  )
    s = flip[s]
  if ((s === "left" || s === "right") && room[s] < ow)
    s = room.top >= oh || room.top >= room.bottom ? "top" : "bottom"
  // start and end follow the reading direction above and below
  const vertical = s === "top" || s === "bottom"
  const rtl = getComputedStyle(trigger).direction === "rtl"
  const a =
    vertical && rtl && align !== "center"
      ? align === "start"
        ? "end"
        : "start"
      : align
  return { side: s, align: a }
}

/**
 * The trigger's box moved by less than a pixel, so the label placed against it lands on the whole pixel the old
 * placing rounded to
 */
function onPixels(
  r: DOMRect,
  el: HTMLElement,
  side: "top" | "bottom" | "left" | "right",
  align: "start" | "center" | "end",
  gap: number
) {
  // Where UI SDK puts it for a size; the old placing measured the label in whole pixels, UI SDK in exact ones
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
