"use client"

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react"
import * as P from "@ui-sdk/react/popover"

/*
 * Popover – a single self-contained file, clean style.
 * A small floating card attached to its trigger: a short form, a few settings, an explanation. It opens on the side
 * you ask for and flips to the other side (or edge) when there is no room, so it is always fully reachable; it lives
 * in the top layer, so no card's overflow cuts it. A press outside, Escape or tabbing away closes it, and the focus
 * goes back to the trigger. It fades and scales in from the side it is attached to.
 * UI SDK's popover runs it: the placing, the dismissal and the focus.
 * The styles are injected below, so no extra files are needed.
 */

export type PopoverProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "title" | "children"
> & {
  open: boolean
  /** Called on a press outside, Escape, or when the focus leaves – set open to false here */
  onClose: () => void
  children?: ReactNode
  /** Where it opens; it flips to the other side when there is no room */
  side?: "bottom" | "top" | "right" | "left"
  /** Which edges line up: start (left, or top beside it) · center · end */
  align?: "start" | "center" | "end"
  /** Gap to the trigger in px */
  offset?: number
  /** The element it is attached to – by default its parent element (wrap trigger and Popover in one element) */
  anchor?: RefObject<HTMLElement | null>
  /** A heading at the top – it also names the popover */
  title?: ReactNode
  /** A quiet line under the title – read out with it */
  description?: ReactNode
  /** The card's width – by default it fits its content */
  width?: number | string
  /** Moves the focus to the first control inside when it opens (or onto the card when there is none) */
  focusOnOpen?: boolean
  /** Only the placing and the open/close: no card, padding or type of its own – your className draws it */
  unstyled?: boolean
  ref?: Ref<HTMLDivElement>
}

export function Popover({
  open,
  onClose,
  children,
  side = "bottom",
  align = "start",
  offset = 6,
  anchor,
  title,
  description,
  width,
  focusOnOpen = true,
  unstyled,
  className,
  style,
  role = "dialog",
  ref,
  ...rest
}: PopoverProps) {
  const panel = useRef<HTMLDivElement | null>(null)
  const close = useRef(onClose)
  close.current = onClose
  // Open from the start (a demo, a restored view) leaves the focus where it is – only an opening moves it
  const [still, setStill] = useState(open)
  if (!open && still) setStill(false)

  const anchorEl = () => anchor?.current ?? panel.current?.parentElement ?? null
  const inside = (n: unknown) =>
    n instanceof Node &&
    (!!panel.current?.contains(n) || !!anchorEl()?.contains(n))
  // The side and edge it lands on, chosen as before: an edge that would stick out switches to the other one, and
  // beside it with no room either way (a phone) it goes under or over. UI SDK places it there and keeps it on screen
  const [fit, setFit] = useState({ side, align })
  const placing = useRef({ ...fit, offset })
  placing.current = { ...fit, offset }
  // Read on every check, so it follows the anchor as it moves. Shifted so the card lands on whole pixels, as before
  const [at] = useState(() => ({
    getBoundingClientRect: () => {
      const r = anchorEl()?.getBoundingClientRect() ?? new DOMRect()
      const { side, align, offset } = placing.current
      return panel.current ? onPixels(r, panel.current, side, align, offset) : r
    },
  }))
  useLayoutEffect(() => {
    if (!open) return
    const update = () => {
      const el = panel.current
      const a = anchorEl()
      if (!el || !a) return
      const next = fitOf(el, a.getBoundingClientRect(), side, align, offset)
      setFit((f) => (f.side === next.side && f.align === next.align ? f : next))
    }
    update()
    window.addEventListener("resize", update)
    window.addEventListener("scroll", update, true)
    // and when its own size changes
    const ro =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update)
    if (panel.current) ro?.observe(panel.current)
    return () => {
      window.removeEventListener("resize", update)
      window.removeEventListener("scroll", update, true)
      ro?.disconnect()
    }
  }, [open, side, align, offset]) // eslint-disable-line react-hooks/exhaustive-deps

  // Tabbing out of the trigger closes it too, not only out of the card
  useEffect(() => {
    if (!open) return
    const out = (e: FocusEvent) => {
      const to = e.relatedTarget
      if (
        anchorEl()?.contains(e.target as Node) &&
        !panel.current?.contains(e.target as Node) &&
        to &&
        !inside(to)
      )
        // Once the focus has landed, so closing doesn't send it back to the trigger
        setTimeout(() => close.current())
    }
    document.addEventListener("focusout", out)
    return () => document.removeEventListener("focusout", out)
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const hasHead = shows(title) || shows(description)
  return (
    <P.Popover
      open={open}
      onOpenChange={(next, details) => {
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
        close.current()
      }}
    >
      <P.PopoverContent
        anchor={at}
        side={fit.side}
        align={fit.align}
        sideOffset={offset}
        initialFocus={
          still || !focusOnOpen
            ? "none"
            : () =>
                panel.current
                  ? (firstControl(panel.current) ?? panel.current)
                  : null
        }
        finalFocus={() => triggerOf(anchorEl(), panel.current)}
        render={(props) => (
          <div
            {...rest}
            {...props}
            ref={(el) => {
              panel.current = el
              const own = (props as { ref?: Ref<HTMLDivElement> }).ref
              for (const r of [own, ref])
                if (typeof r === "function") r(el)
                else if (r) r.current = el
            }}
            className={["ui-popc", className].filter(Boolean).join(" ")}
            data-unstyled={unstyled || undefined}
            role={role}
            aria-labelledby={
              shows(title) ? props["aria-labelledby"] : rest["aria-labelledby"]
            }
            aria-describedby={
              shows(description)
                ? props["aria-describedby"]
                : rest["aria-describedby"]
            }
            tabIndex={-1}
            style={{
              ...props.style,
              ...style,
              ...(width != null && { width, maxWidth: "calc(100vw - 16px)" }),
            }}
          >
            {/* React 19 hoists this into <head> once, no matter how many popovers render */}
            <style href="ui-popover-clean" precedence="default">
              {css}
            </style>
            {hasHead && (
              <div className="ui-popc__head">
                {shows(title) && (
                  <P.PopoverTitle className="ui-popc__title" render={<p />}>
                    {title}
                  </P.PopoverTitle>
                )}
                {shows(description) && (
                  <P.PopoverDescription className="ui-popc__desc">
                    {description}
                  </P.PopoverDescription>
                )}
              </div>
            )}
            {children}
          </div>
        )}
      />
    </P.Popover>
  )
}

/* ---------- Helpers ---------- */

/** Text or an element – not true, false, null or an empty string */
const shows = (v: ReactNode) => v != null && typeof v !== "boolean" && v !== ""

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

/* ---------- Styles ---------- */

const css = /* css */ `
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
`
