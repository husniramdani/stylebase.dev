<!--
  ComboboxContent – the popup that holds the list, rendered at the end of <body> (through bits-ui's Portal) and
  placed against the input box, or against anchor. It matches the anchor's width, flips to the other side when there
  is no room, and stops at the space left on screen. It fades and grows in, and plays that in reverse on close.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";
  import type { ComboboxAlign, ComboboxSide } from "./combobox.svelte";

  export type ComboboxContentProps = HTMLAttributes<HTMLDivElement> & {
    /** Which side the list opens on. It flips when there is no room. */
    side?: ComboboxSide;
    /** Gap between the input and the list, in pixels */
    sideOffset?: number;
    /** How the list lines up with the input */
    align?: ComboboxAlign;
    /** Shift along the input edge, in pixels */
    alignOffset?: number;
    /** What the list lines up with: the object from useComboboxAnchor, or an element */
    anchor?: { current: Element | null } | Element | null;
    /** The popup element */
    ref?: HTMLElement | null;
  };

  type Physical = "top" | "bottom" | "left" | "right";
  const PADDING = 5;
  const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
</script>

<script lang="ts">
  import { Portal } from "bits-ui";
  import { cn } from "cn";
  import { hiddenAbsolute, useCombobox } from "./combobox.svelte";

  let {
    class: className,
    side = "bottom",
    sideOffset = 6,
    align = "start",
    alignOffset = 0,
    anchor,
    ref = $bindable(null),
    children,
    onfocus,
    ...rest
  }: ComboboxContentProps = $props();

  const root = useCombobox();
  const portalId = $props.id();

  let positioner = $state<HTMLElement | null>(null);
  let endDismiss = $state<HTMLElement | null>(null);
  $effect(() => {
    root.positionerEl = positioner;
    return () => {
      if (root.positionerEl === positioner) root.positionerEl = null;
    };
  });
  $effect(() => {
    root.popupEl = ref;
  });
  $effect(() => {
    root.endDismissEl = endDismiss;
  });

  // The positioner's inline style, in the order Base UI writes it; unplaced it sits hidden at the top left
  let placed = $state<string | null>(null);
  let lockedSide: Physical | null = null;

  const anchorEl = () => {
    const value = anchor && "current" in anchor ? anchor.current : anchor;
    return value ?? root.inputGroupEl ?? root.inputEl;
  };

  const dir = () => getComputedStyle(root.inputEl ?? document.documentElement).direction;
  const physical = (): Physical =>
    side === "inline-start" ? (dir() === "rtl" ? "right" : "left") : side === "inline-end" ? (dir() === "rtl" ? "left" : "right") : side;

  // Places the list like Floating UI with Base UI's middleware: offset, flip, shift, size and transform origin
  function place() {
    const reference = anchorEl();
    const floating = positioner;
    if (!reference || !floating || !root.mounted) return;
    const dpr = window.devicePixelRatio || 1;
    const round = (value: number) => Math.round(value * dpr) / dpr;
    const r = reference.getBoundingClientRect();
    const css = getComputedStyle(floating);
    let fw = parseFloat(css.width) || 0;
    let fh = parseFloat(css.height) || 0;
    if (Math.round(fw) !== floating.offsetWidth || Math.round(fh) !== floating.offsetHeight) {
      fw = floating.offsetWidth;
      fh = floating.offsetHeight;
    }
    const vw = window.visualViewport?.width ?? document.documentElement.clientWidth;
    const vh = window.visualViewport?.height ?? document.documentElement.clientHeight;
    const sx = window.scrollX;
    const sy = window.scrollY;

    // Coordinates for a side, before shifting
    const coords = (s: Physical) => {
      const vertical = s === "top" || s === "bottom";
      let x: number;
      let y: number;
      if (vertical) {
        y = s === "bottom" ? r.bottom + sideOffset : r.top - fh - sideOffset;
        const start = r.left;
        x = align === "start" ? start + alignOffset : align === "end" ? r.right - fw - alignOffset : start + r.width / 2 - fw / 2 + alignOffset;
      } else {
        x = s === "right" ? r.right + sideOffset : r.left - fw - sideOffset;
        y = align === "start" ? r.top + alignOffset : align === "end" ? r.bottom - fh - alignOffset : r.top + r.height / 2 - fh / 2 + alignOffset;
      }
      return { x, y };
    };
    const overflow = (x: number, y: number, pad: { top: number; right: number; bottom: number; left: number }) => ({
      top: pad.top - y,
      bottom: y + fh - vh + pad.bottom,
      left: pad.left - x,
      right: x + fw - vw + pad.right,
    });

    // flip: the preferred side, else the opposite one, else whichever overflows less
    const param = physical();
    const preferred = lockedSide ?? param;
    const flipPad = {
      top: PADDING + 1 + (param === "bottom" ? 1 : 0),
      bottom: PADDING + 1 + (param === "top" ? 1 : 0),
      left: PADDING + 1 + (param === "right" ? 1 : 0),
      right: PADDING + 1 + (param === "left" ? 1 : 0),
    };
    const candidates = [preferred, opposite[preferred]].map((s) => {
      const { x, y } = coords(s);
      return { side: s, over: Math.max(0, overflow(x, y, flipPad)[s]) };
    });
    const rendered = (candidates.find((c) => c.over <= 0) ?? [...candidates].sort((a, b) => a.over - b.over)[0]).side;
    if (rendered !== param) lockedSide = rendered;

    // shift along the edge, but keep touching the anchor
    let { x, y } = coords(rendered);
    const vertical = rendered === "top" || rendered === "bottom";
    let shifted = 0;
    if (vertical) {
      const clamped = Math.min(Math.max(x, PADDING), vw - PADDING - fw);
      const limited = Math.min(Math.max(clamped, r.left - fw), r.right);
      shifted = limited - x;
      x = limited;
    } else {
      const clamped = Math.min(Math.max(y, PADDING), vh - PADDING - fh);
      const limited = Math.min(Math.max(clamped, r.top - fh), r.bottom);
      shifted = limited - y;
      y = limited;
    }

    // size: the room left on screen
    const pad = { top: PADDING, right: PADDING, bottom: PADDING, left: PADDING };
    const o = overflow(x, y, pad);
    const maxHeight = fh - o.top - o.bottom;
    const maxWidth = fw - o.left - o.right;
    const availableHeight = vertical ? Math.min(fh - o[rendered], maxHeight) : maxHeight;
    const availableWidth = vertical ? maxWidth : Math.min(fw - o[rendered], maxWidth);
    const ax = r.left + sx;
    const ay = r.top + sy;
    const anchorWidth = (Math.round((ax + r.width) * dpr) - Math.round(ax * dpr)) / dpr;
    const anchorHeight = (Math.round((ay + r.height) * dpr) - Math.round(ay * dpr)) / dpr;

    // transform origin: the anchor's edge, so the list grows out of it
    let cross: string;
    if (align !== "center" && Math.abs(shifted) <= 1) cross = (align === "start") === (vertical && dir() === "rtl") ? "100%" : "0%";
    else
      cross = vertical
        ? `${Math.min(Math.max(r.left + r.width / 2 - x, 0), fw)}px`
        : `${Math.min(Math.max(r.top + r.height / 2 - y, 0), fh)}px`;
    const sideOrigin = rendered === "top" || rendered === "left" ? `calc(100% + ${sideOffset}px)` : `${-sideOffset}px`;
    const origin = vertical ? `${cross} ${sideOrigin}` : `${sideOrigin} ${cross}`;

    root.side = rendered;
    root.align = align;
    placed =
      `position: absolute; top: 0px; left: 0px; --available-width: ${availableWidth}px; --available-height: ${availableHeight}px; ` +
      `--anchor-width: ${anchorWidth}px; --anchor-height: ${anchorHeight}px; --transform-origin: ${origin}; ` +
      `transform: translate(${round(x + sx)}px, ${round(y + sy)}px);` +
      // its own layer on high-density screens, like Floating UI
      (dpr >= 1.5 ? " will-change: transform;" : "");
  }

  // Keep it placed while mounted: on scroll, resize, and when the anchor or the list changes size
  $effect(() => {
    if (!root.mounted || !positioner) {
      placed = null;
      lockedSide = null;
      return;
    }
    const reference = anchorEl();
    place();
    const update = () => place();
    const observer = new ResizeObserver(update);
    if (reference) observer.observe(reference);
    observer.observe(positioner);
    window.addEventListener("scroll", update, { capture: true, passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update, { capture: true });
      window.removeEventListener("resize", update);
    };
  });

  const on = (value: boolean) => (value ? "" : undefined);
  const stateAttrs = $derived({
    "data-open": on(root.open),
    "data-closed": on(!root.open),
    "data-side": root.side,
    "data-align": root.align,
    "data-empty": on(root.listEmpty),
  });
  const positionerStyle = $derived(
    (placed ??
      "position: fixed; top: 0px; left: 0px; --available-width: 100vw; --available-height: 100vh; opacity: 0;") +
      (root.open ? "" : " pointer-events: none;") +
      (root.transitionStatus === "starting" ? " transition: none;" : "")
  );
</script>

{#if root.mounted}
  <Portal>
    <div id={portalId} data-base-ui-portal="">
      <div
        bind:this={positioner}
        {...stateAttrs}
        role="presentation"
        class="isolate z-50"
        style={positionerStyle}
      >
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div
          bind:this={ref}
          {...stateAttrs}
          data-starting-style={on(root.transitionStatus === "starting")}
          data-ending-style={on(root.transitionStatus === "ending")}
          tabindex={-1}
          data-base-ui-focusable=""
          role="presentation"
          data-slot="combobox-content"
          class={cn(
            "group/combobox-content relative max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-36 origin-(--transform-origin) overflow-hidden rounded-xl bg-overlay text-ink shadow-popover duration-150 data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          style={root.transitionStatus === "starting" ? "transition: none;" : ""}
          {...rest}
          onfocus={(event) => {
            onfocus?.(event);
            // Focus stays in the input; the list only shows the highlight
            const listEl = root.listEl();
            if (event.target === event.currentTarget || listEl?.contains(event.target as Node)) root.inputEl?.focus();
          }}
        >
          {@render children?.()}
        </div>
        <!-- svelte-ignore a11y_interactive_supports_focus, a11y_click_events_have_key_events -->
    <span
          bind:this={endDismiss}
          role="button"
          aria-label="Dismiss"
          style={hiddenAbsolute}
          onclick={(event) => root.setOpen(false, { reason: "close-press", event })}
        ></span>
      </div>
    </div>
  </Portal>
{/if}
