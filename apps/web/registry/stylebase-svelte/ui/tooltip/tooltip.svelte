<!--
  Tooltip – a self-contained Svelte 5 component, clean style.
  A small dark label for one control: it shows on hover after a short wait and at once under keyboard focus, and goes
  on Escape, when the pointer leaves, on blur and on a click. Once one is open, its neighbours show at once (the
  skip-delay window), so you can run along a toolbar and read every name. It lives in the top layer, so no card's
  overflow cuts it, and flips to stay on screen. An optional shortcut sits inside it (⌘K). Never interactive content.
  UI SDK's tooltip runs it: the timing, the one-at-a-time group, the placing and the closing.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import { createAttachmentKey, type Attachment } from "svelte/attachments";

  /** Spread these on the trigger element: they hand it to the tooltip, which adds its handlers and aria-describedby */
  export type TooltipTriggerProps = { [key: symbol]: Attachment<HTMLElement> };

  export type TooltipProps = {
    /** The label – a few words; it wraps at about 240px. Empty or null: only the child is rendered */
    content: string | Snippet | null | undefined;
    /** A keyboard shortcut shown after the label, e.g. "⌘K" */
    shortcut?: string;
    /** Exactly one element that takes focus – a button, a link, an Icon Button – with `props` spread on it */
    children: Snippet<[{ props: TooltipTriggerProps }]>;
    /** Where it shows; it flips to the other side when there is no room */
    side?: "top" | "bottom" | "left" | "right";
    /** Which edges line up: start · center · end (start is the left, or the right in RTL) */
    align?: "start" | "center" | "end";
    /** Gap to the trigger in px */
    offset?: number;
    /** How long the pointer rests on the trigger before it shows, in ms – keyboard focus shows it at once */
    delay?: number;
    /** Never shows it, e.g. when a label is not cut off */
    disabled?: boolean;
    /** Controls it from outside (bind:open, or with onOpenChange); leave it out and it opens on its own */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** A class for the label */
    class?: string;
  };

  /** The side it lands on, and the edge UI SDK lines up (start and end swapped in RTL above and below) */
  type Fit = { side: "top" | "bottom" | "left" | "right"; align: "start" | "center" | "end" };

  /** The pointer may cross the gap onto the label without it closing (so it can be read under a magnifier) */
  const GRACE = 120;

  /* ---------- Helpers ---------- */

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

<script lang="ts">
  import { untrack } from "svelte";
  import { Tooltip as Root, TooltipContent, TooltipTrigger } from "@ui-sdk/svelte/tooltip";

  let {
    content,
    shortcut,
    children,
    side = "top",
    align = "center",
    offset = 6,
    delay = 500,
    disabled,
    open: openProp = $bindable(),
    onOpenChange,
    class: className,
  }: TooltipProps = $props();

  let trigger: HTMLElement | null = $state.raw(null);
  let tip: HTMLElement | null = $state.raw(null);
  // The child called preventDefault when the pointer came in: this time the pointer doesn't open it
  let kept = false;
  let shown = $state(false);
  const empty = $derived(content == null || content === "");
  const isOpen = $derived(!disabled && !empty && (openProp ?? shown));
  // UI SDK's open, bound so it follows this one's and writes back its own changes
  let rootOpen = $derived(isOpen);

  function change(next: boolean, details: { reason: string; cancel: () => void }) {
    if (next && details.reason === "trigger-hover" && kept) return details.cancel();
    // A press elsewhere leaves it alone, as before: the focus or the pointer leaving closes it
    if (!next && details.reason === "outside-press") return details.cancel();
    const was = isOpen;
    if (openProp === undefined) shown = next;
    else openProp = next;
    if (next !== was) onOpenChange?.(next);
  }

  // The side it lands on, chosen as before; UI SDK places it there
  let fit: Fit = $state(untrack(() => ({ side, align })));
  // Read on every check, so it follows the trigger as it moves. Shifted so the label lands on whole pixels, as before
  const at = {
    getBoundingClientRect: () => {
      const r = trigger?.getBoundingClientRect() ?? new DOMRect();
      return tip ? onPixels(r, tip, fit.side, fit.align, offset) : r;
    },
  };
  $effect(() => {
    const [on, el, at, s, a, gap] = [isOpen, tip, trigger, side, align, offset];
    if (!on || !el || !at) return;
    const update = () => {
      const next = fitOf(el, at, s, a, gap);
      if (next.side !== fit.side || next.align !== fit.align) fit = next;
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    // and when its own size changes, such as once the font has loaded
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    ro?.observe(el);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      ro?.disconnect();
    };
  });

  const own = createAttachmentKey();
  /**
   * UI SDK's attachment as it is, and one that writes its attributes on the trigger: aria-describedby is added to the
   * trigger's own, and the button type stays the trigger's own
   */
  function triggerProps(part: Record<string | symbol, unknown>, open: boolean): TooltipTriggerProps {
    const out: TooltipTriggerProps = {};
    for (const key of Object.getOwnPropertySymbols(part)) out[key] = part[key] as Attachment<HTMLElement>;
    out[own] = (el) => {
      trigger = el;
      const tipId = part["aria-describedby"] as string | undefined;
      // When the label just repeats the trigger's own name, screen readers only get the shortcut from it
      const name = (el.getAttribute("aria-label") || el.textContent || "").trim();
      const quiet = typeof content === "string" && content.trim() === name;
      const mine = open ? (quiet ? shortcut && tipId && `${tipId}-keys` : tipId) : null;
      // What each attribute was before, so taking the tooltip off puts it back
      const before: Record<string, string | null> = {};
      const set = (k: string, v: string | null | undefined) => {
        if (!(k in before)) before[k] = el.getAttribute(k);
        if (v == null) el.removeAttribute(k);
        else el.setAttribute(k, v);
      };
      for (const [k, v] of Object.entries(part))
        if (k !== "type" && k !== "aria-describedby" && (typeof v === "string" || typeof v === "number"))
          set(k, String(v));
      set("aria-describedby", [el.getAttribute("aria-describedby"), mine].filter(Boolean).join(" ") || null);
      const enter = (e: Event) => (kept = e.defaultPrevented);
      el.addEventListener("pointerenter", enter);
      return () => {
        el.removeEventListener("pointerenter", enter);
        for (const [k, v] of Object.entries(before)) if (v == null) el.removeAttribute(k);
        else el.setAttribute(k, v);
        if (trigger === el) trigger = null;
      };
    };
    return out;
  }
</script>

{#if empty}
  {@render children?.({ props: {} })}
{:else}
  <Root bind:open={rootOpen} {disabled} delay={Math.max(0, delay)} closeDelay={GRACE} type="description" onOpenChange={change}>
    <TooltipTrigger>
      {#snippet render({ props, state })}
        {@render children?.({ props: triggerProps(props, state.open) })}
      {/snippet}
    </TooltipTrigger>
    <TooltipContent anchor={at} side={fit.side} {align} sideOffset={offset}>
      {#snippet render({ props, state })}
        <!-- One element open and closed: UI SDK hides it again once its close has run -->
        <span
          {...props}
          bind:this={tip}
          class={state.open ? ["ui-tipc", className] : undefined}
          data-instant={state.open ? state.instant || undefined : undefined}
        >
          {#if state.open}
            <span class="ui-tipc__text" dir="auto"
              >{#if typeof content === "function"}{@render content()}{:else}{content}{/if}</span
            >
            {#if shortcut}
              <kbd class="ui-tipc__keys" id={`${props.id}-keys`}>{shortcut}</kbd>
            {/if}
          {/if}
        </span>
      {/snippet}
    </TooltipContent>
  </Root>
{/if}

<style>:global {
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
}</style>
