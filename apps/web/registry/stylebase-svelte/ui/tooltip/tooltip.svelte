<!--
  Tooltip – a self-contained Svelte 5 component, clean style.
  A small dark label for one control: it shows on hover after a short wait and at once under keyboard focus, and goes
  on Escape, when the pointer leaves, on blur and on a click. Once one is open, its neighbours show at once (the
  skip-delay window), so you can run along a toolbar and read every name. It lives in the top layer, so no card's
  overflow cuts it, and flips to stay on screen. An optional shortcut sits inside it (⌘K). Never interactive content.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";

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

  /** A neighbour that opens within this many ms of the last one closing shows at once */
  const SKIP = 300;
  /** The pointer may cross the gap onto the label without it closing (so it can be read under a magnifier) */
  const GRACE = 120;

  /** Only one label at a time on the page – and the skip-delay window that makes neighbours show at once */
  const group: { current: { close: () => void } | null; warmUntil: number } = {
    current: null,
    warmUntil: 0,
  };

  /* ---------- Helpers ---------- */

  /** The top layer, so no overflow cuts it and no z-index fights it */
  function showLayer(el: HTMLElement) {
    if ("showPopover" in el && !el.matches(":popover-open")) el.showPopover();
  }
  function hideLayer(el: HTMLElement) {
    if ("hidePopover" in el && el.isConnected && el.matches(":popover-open")) el.hidePopover();
  }

  /**
   * Puts the fixed label next to the trigger: on the preferred side, or the other one when that has more room (beside it
   * with no room either way: above or under it); the edge it lines up with switches when it would stick out, and it is
   * pushed inside the window as a last resort
   */
  function place(
    el: HTMLElement,
    trigger: HTMLElement,
    side: "top" | "bottom" | "left" | "right",
    align: "start" | "center" | "end",
    gap: number,
  ) {
    const pad = 8;
    const r = trigger.getBoundingClientRect();
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const room = {
      bottom: vh - r.bottom - gap - pad,
      top: r.top - gap - pad,
      right: vw - r.right - gap - pad,
      left: r.left - gap - pad,
    };
    const flip = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
    let s: keyof typeof room = side;
    if (room[s] < (s === "top" || s === "bottom" ? h : w) && room[flip[s]] > room[s]) s = flip[s];
    if ((s === "left" || s === "right") && room[s] < w) s = room.top >= h || room.top >= room.bottom ? "top" : "bottom";
    // start and end follow the reading direction above and below
    const rtl = getComputedStyle(trigger).direction === "rtl";
    const a =
      (s === "top" || s === "bottom") && rtl && align !== "center" ? (align === "start" ? "end" : "start") : align;
    let top: number;
    let left: number;
    if (s === "top" || s === "bottom") {
      top = s === "bottom" ? r.bottom + gap : r.top - gap - h;
      left = a === "start" ? r.left : a === "end" ? r.right - w : r.left + r.width / 2 - w / 2;
      left = Math.min(Math.max(pad, left), vw - pad - w);
    } else {
      left = s === "right" ? r.right + gap : r.left - gap - w;
      top = a === "start" ? r.top : a === "end" ? r.bottom - h : r.top + r.height / 2 - h / 2;
      top = Math.min(Math.max(pad, top), Math.max(pad, vh - pad - h));
    }
    el.style.top = `${Math.round(top)}px`;
    el.style.left = `${Math.round(left)}px`;
    el.dataset.side = s;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { createAttachmentKey } from "svelte/attachments";
  import { on } from "svelte/events";

  let {
    content,
    shortcut,
    children,
    side = "top",
    align = "center",
    offset = 6,
    delay = 500,
    disabled,
    open = $bindable(),
    onOpenChange,
    class: className,
  }: TooltipProps = $props();

  const uid = $props.id();
  const tipId = `${uid}-tip`;
  const keysId = `${uid}-keys`;
  let trigger: HTMLElement | null = $state.raw(null);
  let tip: HTMLSpanElement | null = $state(null);
  let timer = 0;
  // After a click or Escape it stays closed until the pointer leaves or the focus goes
  let blocked = false;
  let shown = $state(false);
  let instant = $state(false);
  let quiet = $state(false);
  const empty = $derived(content == null || typeof content === "boolean" || content === "");
  const isOpen = $derived(!disabled && !empty && (open ?? shown));

  const change = (v: boolean) => {
    window.clearTimeout(timer);
    const was = isOpen;
    if (open === undefined) shown = v;
    else open = v;
    if (v !== was) onOpenChange?.(v);
  };
  const me = { close: () => change(false) };

  const show = (now: boolean) => {
    window.clearTimeout(timer);
    const el = trigger;
    if (disabled || empty || blocked || !el || el.getAttribute("aria-expanded") === "true") return;
    // A neighbour is open, or one just closed: no wait and no fade
    const warm = (group.current && group.current !== me) || Date.now() < group.warmUntil;
    if (now || warm) {
      instant = !!warm;
      change(true);
    } else {
      timer = window.setTimeout(
        () => {
          instant = false;
          change(true);
        },
        Math.max(0, delay),
      );
    }
  };
  const hide = (later = false) => {
    window.clearTimeout(timer);
    if (later) timer = window.setTimeout(() => change(false), GRACE);
    else change(false);
  };

  // One at a time: opening this one closes the other; closing opens the skip-delay window
  $effect(() => {
    if (!isOpen) return;
    return untrack(() => {
      const self = me;
      if (group.current && group.current !== self) group.current.close();
      group.current = self;
      // When the label just repeats the trigger's own name, screen readers only get the shortcut from it
      const el = trigger;
      const name = (el?.getAttribute("aria-label") || el?.textContent || "").trim();
      quiet = typeof content === "string" && content.trim() === name;
      return () => {
        if (group.current === self) {
          group.current = null;
          group.warmUntil = Date.now() + SKIP;
        }
      };
    });
  });

  $effect(() => () => window.clearTimeout(timer));

  // Into the top layer next to the trigger before paint; it follows on scroll and resize
  $effect(() => {
    const el = tip;
    const s = side;
    const a = align;
    const gap = offset;
    if (!isOpen || !el) return;
    return untrack(() => {
      showLayer(el);
      const update = () => {
        if (trigger) place(el, trigger, s, a, gap);
      };
      update();
      window.addEventListener("resize", update);
      window.addEventListener("scroll", update, true);
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
      ro?.observe(el);
      return () => {
        window.removeEventListener("resize", update);
        window.removeEventListener("scroll", update, true);
        ro?.disconnect();
        hideLayer(el);
      };
    });
  });

  // Escape closes it first – caught early, so a dialog around it stays open
  $effect(() => {
    if (!isOpen) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      e.stopPropagation();
      blocked = true;
      change(false);
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });

  // While it shows, the trigger points to it – added to any aria-describedby the trigger already has
  const describedBy = $derived(isOpen ? (quiet ? (shortcut ? keysId : null) : tipId) : null);
  $effect(() => {
    const el = trigger;
    const id = describedBy;
    if (!el || !id) return;
    untrack(() => {
      const own = el.getAttribute("aria-describedby");
      el.setAttribute("aria-describedby", own ? `${own} ${id}` : id);
    });
    return () => {
      const rest = (el.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter((token) => token && token !== id)
        .join(" ");
      if (rest) el.setAttribute("aria-describedby", rest);
      else el.removeAttribute("aria-describedby");
    };
  });

  // The trigger's own handlers run first (`on` keeps Svelte's order); when one calls preventDefault, the tooltip
  // leaves the event alone
  const attach: Attachment<HTMLElement> = (el) => {
    trigger = el;
    const mine =
      <E extends Event>(fn: (e: E) => void) =>
      (e: E) => {
        if (!e.defaultPrevented) fn(e);
      };
    const off = [
      // Touch has no hover: a tap never opens it (the label must not live only in a tooltip)
      on(
        el,
        "pointerenter",
        mine((e: PointerEvent) => {
          if (e.pointerType !== "touch") show(false);
        }),
      ),
      on(
        el,
        "pointerleave",
        mine((e: PointerEvent) => {
          blocked = false;
          if (e.pointerType !== "touch") hide(true);
        }),
      ),
      on(
        el,
        "pointerdown",
        mine(() => {
          blocked = true;
          hide();
        }),
      ),
      on(
        el,
        "click",
        mine(() => {
          blocked = true;
          hide();
        }),
      ),
      // Keyboard focus shows it at once; a click's focus does not
      on(
        el,
        "focus",
        mine(() => {
          let visible = true;
          try {
            visible = el.matches(":focus-visible");
          } catch {
            // No :focus-visible support: treat it as keyboard focus
          }
          if (visible) show(true);
        }),
      ),
      on(
        el,
        "blur",
        mine(() => {
          blocked = false;
          hide();
        }),
      ),
    ];
    return () => {
      for (const remove of off) remove();
      if (trigger === el) trigger = null;
    };
  };
  const triggerProps: TooltipTriggerProps = { [createAttachmentKey()]: attach };
</script>

{@render children?.({ props: triggerProps })}
{#if isOpen}
  <span
    bind:this={tip}
    id={tipId}
    role="tooltip"
    class={["ui-tipc", className]}
    popover="manual"
    data-side={side}
    data-instant={instant || undefined}
    onpointerenter={() => window.clearTimeout(timer)}
    onpointerleave={() => hide(true)}
  >
    <span class="ui-tipc__text" dir="auto">{#if typeof content === "function"}{@render content()}{:else}{content}{/if}</span>
    {#if shortcut}
      <kbd class="ui-tipc__keys" id={keysId}>{shortcut}</kbd>
    {/if}
  </span>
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
