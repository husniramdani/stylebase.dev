<!--
  Segmented Control (Clean) – switch between two to six options, a self-contained Svelte 5 component.
  Clean style: "buttons" (the default): separate quiet chips with a hairline, the active one filled light gray;
  "tray": a compact light-gray track with a white raised pill; "underline": text tabs with a sliding line.
  The indicator slides to the picked option, short and crisp – its leading edge runs a touch ahead.
  Labels keep one weight, so nothing shifts; when a label or count changes the control morphs to its new size.
  Arrow keys, Home and End move and select; press the pill and drag it across the options to pick as you go.
  If it doesn't fit (phones), it scrolls sideways with soft edges and keeps the active option in view.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  export type SegmentOption<T extends string = string> = {
    value: T;
    label?: string | Snippet;
    icon?: Snippet;
    /** A small gray number after the label, e.g. unread items */
    count?: number | string;
    /** A small tinted tag after the label, e.g. "Save 20%" */
    badge?: string | Snippet;
    disabled?: boolean;
    /** Accessible name – needed when the option only shows an icon */
    ariaLabel?: string;
    /** With kind="tabs": the id of the panel this tab shows */
    controls?: string;
  };

  export type SegmentedControlProps<T extends string = string> = {
    options: SegmentOption<T>[];
    /** The picked value – use bind:value for two-way binding */
    value?: T;
    /** Starting value when uncontrolled – defaults to the first enabled option */
    defaultValue?: T;
    /** Called with the new value – on click, while dragging the indicator and on arrow keys */
    onValueChange?: (value: T) => void;
    size?: "sm" | "md" | "lg";
    /** "buttons" = separate chips, the active one filled; "tray" = light track with a raised pill; "underline" = text tabs with a sliding line */
    variant?: "buttons" | "tray" | "underline";
    /** Fill the container with equal segments */
    fullWidth?: boolean;
    /** "radio" (a radiogroup, the default) or "tabs" (a tablist that switches panels) */
    kind?: "radio" | "tabs";
    disabled?: boolean;
    "aria-label"?: string;
    "aria-labelledby"?: string;
    class?: string;
  };

  /** 1284 → "1,284"; NaN and Infinity show nothing */
  const countText = (c: number | string | undefined) =>
    typeof c === "number" ? (Number.isFinite(c) ? c.toLocaleString("en-US") : null) : c;
</script>

<script lang="ts" generics="T extends string = string">
  import { untrack } from "svelte";
  import { SegmentedControl as SdkSegmentedControl, SegmentedControlItem } from "@ui-sdk/svelte/segmented-control";
  import { Tabs, TabsList, TabsTab } from "@ui-sdk/svelte/tabs";

  let {
    options: rawOptions,
    value = $bindable(),
    defaultValue,
    onValueChange,
    size: sizeProp = "md",
    variant: variantProp = "buttons",
    fullWidth = false,
    kind = "radio",
    disabled = false,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledby,
    class: className,
  }: SegmentedControlProps<T> = $props();

  // Gaps and repeated values are dropped – one value, one option
  const options = $derived.by(() => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- scratch set for one pass, not state
    const seen = new Set<string>();
    return (Array.isArray(rawOptions) ? rawOptions : []).filter((o): o is SegmentOption<T> => {
      if (!o || o.value == null || seen.has(String(o.value))) return false;
      seen.add(String(o.value));
      return true;
    });
  });
  // Unknown sizes and variants fall back to the defaults
  const size = $derived(sizeProp === "sm" || sizeProp === "lg" ? sizeProp : "md");
  const variant = $derived(variantProp === "tray" || variantProp === "underline" ? variantProp : "buttons");
  const inner = untrack(() => defaultValue ?? options.find((o) => !o.disabled)?.value);
  // Up to date the moment it's set – dragging picks several options in one frame
  const current = $derived(value !== undefined ? value : inner);

  let root: HTMLDivElement | null = $state(null);
  let scroller: HTMLDivElement | null = $state(null);
  let track: HTMLDivElement | null = $state(null);
  let pill: HTMLSpanElement | null = $state(null);
  let gliding = false;
  let glideTimer = 0;
  let placed: T | undefined;
  let press: { id: number; touch: boolean; drag: boolean; x: number; moved: boolean } | null = null;

  const buttons = () => Array.from(track?.querySelectorAll<HTMLElement>(":scope > .ui-segc__opt") ?? []);
  const activeIndex = $derived(options.findIndex((o) => o.value === current));
  const isTabs = $derived(kind === "tabs");

  const select = (v: T) => {
    const opt = options.find((o) => o.value === v);
    if (!opt || opt.disabled || disabled || v === current) return;
    value = v;
    onValueChange?.(v);
  };

  /** Buttons get the width of their content, so a changed label or count makes them – and the control – glide to the new size */
  const measure = () => {
    const els = buttons();
    if (!els.length || !track) return;
    const cs = getComputedStyle(els[0]);
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const widths = els.map((b) => (b.firstElementChild as HTMLElement).offsetWidth + pad);
    if (fullWidth) {
      track.style.setProperty("--ui-segc-min", `${Math.max(...widths)}px`);
      els.forEach((b) => (b.style.width = ""));
    } else els.forEach((b, i) => (b.style.width = `${widths[i]}px`));
  };

  /** Moves the pill (or line) under the active option. Without `animate` it follows at once – unless a glide is still running */
  const place = (animate: boolean) => {
    const t = track;
    const p = pill;
    if (!t || !p) return;
    const btn = t.querySelector<HTMLElement>(":scope > .ui-segc__opt[data-active]");
    if (!btn || !btn.offsetWidth) {
      p.style.opacity = "0";
      return;
    }
    let x = btn.offsetLeft;
    let w = btn.offsetWidth;
    // The line sits under the text only, not under the whole button
    if (variant === "underline") {
      const content = btn.firstElementChild as HTMLElement;
      x += content.offsetLeft;
      w = content.offsetWidth;
    }
    const instant = !p.dataset.ready || (!animate && !gliding);
    const prev = parseFloat(p.style.left) || 0;
    // The edge facing the target leads, the other one trails – the stretch
    if (!instant && x !== prev) p.dataset.dir = x > prev ? "right" : "left";
    if (instant) p.style.transition = "none";
    p.style.opacity = "1";
    p.style.left = `${x}px`;
    p.style.right = `${t.clientWidth - x - w}px`;
    if (instant) {
      p.dataset.ready = "1";
      void p.offsetWidth;
      p.style.transition = "";
    }
  };

  /** Soft edges only on the sides that can scroll */
  const fades = () => {
    const s = scroller;
    if (!s) return;
    const max = s.scrollWidth - s.clientWidth;
    root?.toggleAttribute("data-overflow", max > 1);
    s.style.setProperty("--ui-segc-fade-l", s.scrollLeft > 1 ? "24px" : "0px");
    s.style.setProperty("--ui-segc-fade-r", s.scrollLeft < max - 1 ? "24px" : "0px");
  };

  /** Keeps the active option in view when the control scrolls */
  const reveal = (smooth: boolean) => {
    const s = scroller;
    const t = track;
    const btn = t?.querySelector<HTMLElement>(":scope > .ui-segc__opt[data-active]");
    if (!s || !t || !btn || s.scrollWidth <= s.clientWidth + 1) return;
    const left = t.offsetLeft + btn.offsetLeft - (s.clientWidth - btn.offsetWidth) / 2;
    s.scrollTo({ left: Math.max(0, left), behavior: smooth ? "smooth" : "auto" });
  };

  // Sizes: measured on mount and whenever a label, the container or the font changes
  $effect(() => {
    // Swapped options (the same count, other values) are new elements, so they are observed again too
    void [options.map((o) => String(o.value)).join("\n"), fullWidth, variant, size];
    const t = track;
    const s = scroller;
    if (!t || !s) return;
    return untrack(() => {
      const sync = () => {
        measure();
        place(false);
        fades();
      };
      sync();
      // Width transitions only after the first measure, so nothing grows in on load
      const ready = requestAnimationFrame(() => root?.setAttribute("data-ready", ""));
      // One frame later, so setting widths inside the observer never loops
      let frame = 0;
      const ro = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(sync);
      });
      ro.observe(s);
      ro.observe(t);
      t.querySelectorAll(".ui-segc__opt, .ui-segc__content").forEach((el) => ro.observe(el));
      return () => {
        ro.disconnect();
        cancelAnimationFrame(frame);
        cancelAnimationFrame(ready);
      };
    });
  });

  // A new value: the pill glides there, focus follows if it was inside, and a scrolling control brings it into view
  $effect(() => {
    const now = current;
    untrack(() => {
      if (placed === now) return;
      const first = placed === undefined;
      placed = now;
      if (!first) {
        gliding = true;
        clearTimeout(glideTimer);
        glideTimer = window.setTimeout(() => (gliding = false), 240);
      }
      place(!first);
      reveal(!first);
      const t = track;
      if (!first && t && t.contains(document.activeElement)) buttons()[activeIndex]?.focus({ preventScroll: true });
    });
  });

  $effect(() => () => clearTimeout(glideTimer));

  /* ---------- Keyboard ---------- */

  // UI SDK moves and checks with the arrow keys (and, as tabs, Home and End). A radio group has no Home or End, so they stay here
  const onkeydown = (e: KeyboardEvent) => {
    if (kind === "tabs" || (e.key !== "Home" && e.key !== "End")) return;
    const enabled = options.filter((o) => !o.disabled);
    if (!enabled.length || disabled) return;
    const target = e.key === "Home" ? enabled[0] : enabled[enabled.length - 1];
    e.preventDefault();
    select(target.value);
    buttons()[options.indexOf(target)]?.focus();
  };
  const change = (v: string | null) => {
    if (v != null) select(v as T);
  };

  /* ---------- Pointer: press feedback and dragging across options ---------- */

  /** The option under (or nearest to) a horizontal pointer position */
  const optionAt = (clientX: number) => {
    let best = -1;
    let dist = Infinity;
    buttons().forEach((b, i) => {
      const r = b.getBoundingClientRect();
      const d = clientX < r.left ? r.left - clientX : clientX > r.right ? clientX - r.right : 0;
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return options[best];
  };

  const endPress = () => {
    press = null;
    root?.removeAttribute("data-pressed");
  };

  const onpointerdown = (e: PointerEvent & { currentTarget: HTMLDivElement }) => {
    if (disabled || e.button !== 0) return;
    const opt = optionAt(e.clientX);
    if (!opt || opt.disabled) return;
    const touch = e.pointerType === "touch";
    // Touch: picks on lift (so swiping to scroll doesn't pick), but the pill itself can be dragged right away
    const drag = !touch || opt.value === current;
    press = { id: e.pointerId, touch, drag, x: e.clientX, moved: false };
    if (drag) root?.setAttribute("data-pressed", "");
    if (!touch) {
      select(opt.value);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture is a nicety */
      }
    }
  };

  const onpointermove = (e: PointerEvent) => {
    const p = press;
    if (!p || p.id !== e.pointerId) return;
    if (!p.moved && Math.abs(e.clientX - p.x) < (p.touch ? 8 : 3)) return;
    p.moved = true;
    if (!p.drag) return;
    const opt = optionAt(e.clientX);
    if (opt && !opt.disabled) select(opt.value);
  };

  const onpointerup = (e: PointerEvent) => {
    const p = press;
    if (!p || p.id !== e.pointerId) return;
    if (p.touch && !p.moved) {
      const opt = optionAt(e.clientX);
      if (opt) select(opt.value);
    }
    endPress();
  };
</script>

<!-- Written without whitespace between tags, so no stray text nodes end up in an option's name -->
{#snippet node(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

<div
  bind:this={root}
  class={["ui-segc", className]}
  data-size={size}
  data-variant={variant}
  data-full={fullWidth || undefined}
  data-disabled={disabled || undefined}
>
  {#snippet trackEl(part: Record<string, unknown>)}
    <div
      {...part}
      bind:this={track}
      class="ui-segc__track"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-disabled={disabled || undefined}
      aria-orientation={isTabs ? "horizontal" : undefined}
      {onkeydown}
      {onpointerdown}
      {onpointermove}
      {onpointerup}
      onpointercancel={endPress}
      onlostpointercapture={endPress}
    >
      <span bind:this={pill} class="ui-segc__pill" aria-hidden="true"></span
      >{#each options as o, i (String(o.value))}
        {#if isTabs && (o.disabled || disabled)}
          <!-- A disabled tab stays out of UI SDK's tabs, so the arrow keys skip it as before -->
          {@render optionEl({ role: "tab", "aria-selected": i === activeIndex, tabindex: -1 }, o, i)}
        {:else if isTabs}
          <TabsTab value={String(o.value)}>
            {#snippet render({ props: row })}{@render optionEl(row, o, i)}{/snippet}
          </TabsTab>
        {:else}
          <SegmentedControlItem value={String(o.value)} disabled={o.disabled || disabled}>
            {#snippet render({ props: row })}{@render optionEl(row, o, i)}{/snippet}
          </SegmentedControlItem>
        {/if}
      {/each}
    </div>
  {/snippet}
  {#snippet optionEl(row: Record<string, unknown>, o: SegmentOption<T>, i: number)}
    {@const active = i === activeIndex}
    <!-- Without a label or icon the value names the option; NaN counts show nothing -->
    {@const label = o.label ?? (o.icon ? null : String(o.value))}
    {@const count = countText(o.count)}
    <button
      {...row}
      type="button"
      class="ui-segc__opt"
      aria-controls={isTabs ? o.controls : undefined}
      aria-label={o.ariaLabel}
      data-active={active || undefined}
      disabled={o.disabled || disabled}
    >
      <!-- One weight for both states – only the color changes, so nothing shifts -->
      <span class="ui-segc__content"
        >{#if o.icon}<span
            class="ui-segc__icon"
            onerrorcapture={(e) => ((e.target as HTMLElement).style.visibility = "hidden")}>{@render o.icon()}</span
          >{/if}{#if label != null}<span class="ui-segc__label" dir="auto">{@render node(label)}</span>{/if}{#if count != null && count !== ""}{#key String(count)}<span
              class="ui-segc__count">{count}</span
            >{/key}{/if}{#if o.badge != null}<span class="ui-segc__badge">{@render node(o.badge)}</span>{/if}</span
      >
    </button>
  {/snippet}
  {#if isTabs}
    <Tabs bind:value={() => current ?? null, () => {}} onValueChange={change}>
      {#snippet render({ props: outer })}
        <div {...outer} bind:this={scroller} class="ui-segc__scroller" data-orientation={undefined} data-activation-direction={undefined} onscroll={fades}>
          <TabsList>
            {#snippet render({ props: part })}{@render trackEl(part)}{/snippet}
          </TabsList>
        </div>
      {/snippet}
    </Tabs>
  {:else}
    <div bind:this={scroller} class="ui-segc__scroller" onscroll={fades}>
      <SdkSegmentedControl bind:value={() => current ?? null, () => {}} onValueChange={change} {disabled}>
        {#snippet render({ props: part })}{@render trackEl(part)}{/snippet}
      </SdkSegmentedControl>
    </div>
  {/if}
</div>

<style>:global {
/* Animatable custom properties: the equal segment width and the soft edges glide too */
@property --ui-segc-min { syntax: "<length>"; inherits: true; initial-value: 0px; }
@property --ui-segc-fade-l { syntax: "<length>"; inherits: false; initial-value: 0px; }
@property --ui-segc-fade-r { syntax: "<length>"; inherits: false; initial-value: 0px; }

.ui-segc {
  --ui-segc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-segc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-segc-hover-text: rgba(0, 0, 0, 0.75);
  --ui-segc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-segc-wash: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-segc-fill: rgba(0, 0, 0, 0.06);
  --ui-segc-track: var(--sb-subtle, rgba(0, 0, 0, 0.04));
  --ui-segc-card: var(--sb-surface, #fefefe);
  --ui-segc-card-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-segc-accent: rgba(0, 96, 226, 0.765);
  --ui-segc-accent-soft: rgba(0, 96, 226, 0.08);
  --ui-segc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-segc-ease: cubic-bezier(0.25, 0.9, 0.3, 1);
  /* Size: md – 28px chips, 4px 10px */
  --ui-segc-h: 28px;
  --ui-segc-px: 10px;
  --ui-segc-fs: 13px;
  --ui-segc-lh: 20px;
  --ui-segc-icon: 16px;
  --ui-segc-gap: 8px;
  --ui-segc-pad: 2px;
  --ui-segc-ring: 4px;
  box-sizing: border-box;
  display: inline-flex;
  max-width: 100%;
  min-width: 0;
  vertical-align: middle;
  border-radius: calc(var(--sb-radius, 7px) + 1px);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: var(--ui-segc-fs);
  font-weight: 500;
  line-height: var(--ui-segc-lh);
  color: var(--ui-segc-text);
  -webkit-font-smoothing: antialiased;
}
.ui-segc[data-size="sm"] { --ui-segc-h: 24px; --ui-segc-px: 8px; --ui-segc-fs: 12px; --ui-segc-lh: 16px; --ui-segc-icon: 14px; --ui-segc-gap: 6px; }
.ui-segc[data-size="lg"] { --ui-segc-h: 32px; --ui-segc-px: 12px; --ui-segc-icon: 16px; --ui-segc-gap: 8px; }
.ui-segc[data-full] { display: flex; width: 100%; }
.ui-segc[data-disabled] { opacity: 0.5; pointer-events: none; }
.ui-segc *, .ui-segc *::before, .ui-segc *::after { box-sizing: border-box; }
:where(.ui-segc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
:where(.ui-segc) svg { display: block; flex: none; }

/* Scrolls sideways only when it doesn't fit; the padding keeps focus rings from being cut off */
.ui-segc__scroller {
  position: relative;
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  padding: var(--ui-segc-pad);
  border-radius: inherit;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-mask-image: linear-gradient(to right, transparent, #000 var(--ui-segc-fade-l), #000 calc(100% - var(--ui-segc-fade-r)), transparent);
  mask-image: linear-gradient(to right, transparent, #000 var(--ui-segc-fade-l), #000 calc(100% - var(--ui-segc-fade-r)), transparent);
  transition: --ui-segc-fade-l 160ms ease, --ui-segc-fade-r 160ms ease;
}
.ui-segc__scroller::-webkit-scrollbar { display: none; }

.ui-segc__track {
  position: relative;
  display: flex;
  width: max-content;
  min-width: 100%;
  /* Horizontal drags move the indicator; vertical ones still scroll the page */
  touch-action: pan-y;
  -webkit-user-select: none;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
/* When it scrolls, swipes scroll it instead of dragging the indicator */
.ui-segc[data-overflow] .ui-segc__track { touch-action: pan-x pan-y; }
/* Equal segments, each as wide as the widest one needs */
.ui-segc[data-full] .ui-segc__track { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(var(--ui-segc-min), 1fr); }
.ui-segc[data-ready] .ui-segc__track { transition: --ui-segc-min 200ms var(--ui-segc-ease); }

/* An option */
.ui-segc__opt {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  height: var(--ui-segc-h);
  padding: 0 var(--ui-segc-px);
  overflow: clip;
  border-radius: calc(var(--sb-radius, 7px) - 1px);
  white-space: nowrap;
  /* Hover washes are short and crisp, in and out */
  transition: color 90ms ease, background-color 90ms ease;
}
.ui-segc[data-ready]:not([data-full]) .ui-segc__opt { transition: color 90ms ease, background-color 90ms ease, width 200ms var(--ui-segc-ease); }
.ui-segc__opt[data-active] { color: var(--ui-segc-ink); }
.ui-segc__opt:disabled { opacity: 0.4; cursor: not-allowed; }
.ui-segc__opt:focus-visible { outline: 2px solid var(--ui-segc-focus); outline-offset: -2px; }
@media (hover: hover) {
  .ui-segc__opt:not([data-active]):not(:disabled):hover { background-color: var(--ui-segc-wash); }
}

.ui-segc__content { display: inline-flex; flex: none; align-items: center; gap: 6px; }
.ui-segc[data-size="sm"] .ui-segc__content { gap: 5px; }
.ui-segc__icon { display: grid; place-items: center; width: var(--ui-segc-icon); height: var(--ui-segc-icon); color: var(--sb-muted, rgba(0, 0, 0, 0.447)); transition: color 90ms ease; }
.ui-segc__opt[data-active] .ui-segc__icon { color: var(--ui-segc-ink); }
.ui-segc__icon svg, .ui-segc__icon img { width: 100%; height: 100%; }
/* Images fill the tile without leaving it, whatever their shape */
.ui-segc__icon { overflow: hidden; }
.ui-segc__icon img { display: block; object-fit: contain; }
.ui-segc__label { display: block; }

.ui-segc__count {
  display: inline-grid;
  place-items: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: var(--sb-radius-sm, 5px);
  background: var(--ui-segc-fill);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ui-segc-text);
  animation: ui-segc-in 200ms var(--ui-segc-ease) both;
}
.ui-segc__opt[data-active] .ui-segc__count { background: var(--ui-segc-card); box-shadow: 0 0 0 0.5px var(--ui-segc-line); color: var(--ui-segc-ink); }
.ui-segc[data-size="sm"] .ui-segc__count { min-width: 14px; height: 14px; padding: 0 3px; border-radius: calc(var(--sb-radius-sm, 5px) - 1px); font-size: 10px; line-height: 14px; }
.ui-segc__badge {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--sb-radius-sm, 5px);
  background: var(--ui-segc-accent-soft);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  color: var(--ui-segc-accent);
}
.ui-segc[data-size="sm"] .ui-segc__badge { height: 16px; padding: 0 5px; font-size: 10px; }

/* The indicator: left and right edges slide separately – the one facing the target leads a touch. Short and crisp */
.ui-segc__pill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 100%;
  z-index: 0;
  border-radius: calc(var(--sb-radius, 7px) - 1px);
  background: var(--ui-segc-fill);
  opacity: 0;
  pointer-events: none;
  transition: left 200ms var(--ui-segc-ease), right 200ms var(--ui-segc-ease), scale 120ms var(--ui-segc-ease), opacity 120ms ease;
}
.ui-segc__pill[data-dir="right"] { transition-duration: 220ms, 160ms, 120ms, 120ms; }
.ui-segc__pill[data-dir="left"] { transition-duration: 160ms, 220ms, 120ms, 120ms; }
/* Press feedback: the indicator gives a little while held or dragged */
.ui-segc[data-pressed]:not([data-variant="underline"]) .ui-segc__pill { scale: 0.97; }

/* Buttons (default): separate chips with a hairline; the light-gray fill slides to the active one.
   The control reaches a few px past its box so focus rings are never clipped, and still lines up with its neighbours */
.ui-segc[data-variant="buttons"] { --ui-segc-pad: var(--ui-segc-ring); margin: calc(var(--ui-segc-ring) * -1); max-width: calc(100% + var(--ui-segc-ring) * 2); }
.ui-segc[data-variant="buttons"][data-full] { width: calc(100% + var(--ui-segc-ring) * 2); }
.ui-segc[data-variant="buttons"] .ui-segc__track { gap: var(--ui-segc-gap); }
.ui-segc[data-variant="buttons"] .ui-segc__opt { box-shadow: inset 0 0 0 0.5px var(--ui-segc-line); }
.ui-segc[data-variant="buttons"] .ui-segc__opt:focus-visible { outline-offset: 2px; }

/* Tray: a compact light-gray track with a white raised pill */
.ui-segc[data-variant="tray"] { background: var(--ui-segc-track); }
.ui-segc[data-variant="tray"] .ui-segc__opt { height: calc(var(--ui-segc-h) - var(--ui-segc-pad) * 2); }
.ui-segc[data-variant="tray"] .ui-segc__pill { background: var(--ui-segc-card); box-shadow: var(--ui-segc-card-shadow); }

/* Underline: text tabs on a hairline */
.ui-segc[data-variant="underline"] { --ui-segc-px: 2px; --ui-segc-gap: 20px; border-radius: 0; box-shadow: inset 0 -0.5px 0 var(--ui-segc-line); }
.ui-segc[data-variant="underline"] .ui-segc__scroller { padding: 0; }
.ui-segc[data-variant="underline"]:not([data-full]) .ui-segc__track { gap: var(--ui-segc-gap); }
.ui-segc[data-variant="underline"][data-full] { --ui-segc-px: 10px; }
.ui-segc[data-variant="underline"] .ui-segc__opt { height: calc(var(--ui-segc-h) + 6px); }
.ui-segc[data-variant="underline"] .ui-segc__opt:focus-visible { outline-offset: -2px; }
.ui-segc[data-variant="underline"] .ui-segc__pill { top: auto; height: 1.5px; border-radius: 1.5px 1.5px 0 0; background: var(--ui-segc-ink); }
@media (hover: hover) {
  .ui-segc[data-variant="underline"] .ui-segc__opt:not([data-active]):not(:disabled):hover { background-color: transparent; color: var(--ui-segc-hover-text); }
}

@keyframes ui-segc-in { from { opacity: 0; transform: translateY(2px); filter: blur(2px); } to { opacity: 1; transform: none; filter: none; } }

/* Touch screens: every option at least 40px tall */
@media (hover: none) and (pointer: coarse) {
  .ui-segc[data-size] { --ui-segc-h: 40px; }
  .ui-segc[data-size="lg"] { --ui-segc-h: 44px; }
  .ui-segc[data-variant="tray"][data-size] { --ui-segc-h: 44px; }
  .ui-segc[data-variant="underline"] .ui-segc__opt { height: var(--ui-segc-h); }
}
@media (prefers-reduced-motion: reduce) {
  .ui-segc *, .ui-segc *::before, .ui-segc *::after { animation: none !important; transition: none !important; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-segc {
  --ui-segc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-segc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-segc-hover-text: rgba(255, 255, 255, 0.78);
  --ui-segc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-segc-wash: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-segc-fill: rgba(255, 255, 255, 0.08);
  --ui-segc-track: var(--sb-subtle, rgba(255, 255, 255, 0.05));
  --ui-segc-card: var(--sb-surface, #2c2c2f);
  --ui-segc-card-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px rgba(0, 0, 0, 0.4);
  --ui-segc-accent: var(--sb-blue, #50b2fd);
  --ui-segc-accent-soft: rgba(77, 141, 255, 0.14);
  --ui-segc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-segc__icon { color: var(--sb-muted, rgba(254, 254, 254, 0.46)); }
:where(.dark, [data-theme="dark"]) .ui-segc__opt[data-active] .ui-segc__icon { color: var(--ui-segc-ink); }
}</style>
