<!--
  Button – a self-contained Svelte 5 component, clean style.
  Clean style: a dark chip, a white button with hairline shadows, a quiet ghost and a minimal red fill.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  export type ButtonProps = HTMLButtonAttributes & {
    /** primary: a dark chip · secondary: white with a hairline shadow · ghost: text only · destructive: a light red fill, for deleting */
    variant?: "primary" | "secondary" | "ghost" | "destructive";
    size?: "sm" | "md" | "lg";
    /** Shows a shimmer over the label and blocks clicks */
    loading?: boolean;
    /** Icon before the label, e.g. an inline SVG */
    icon?: Snippet;
    /** Icon after the label */
    iconRight?: Snippet;
    /** The underlying <button>, for focus or measuring */
    ref?: HTMLButtonElement | null;
  };

  const VARIANTS = ["primary", "secondary", "ghost", "destructive"];
  const SIZES = ["sm", "md", "lg"];

  /** An icon image that fails to load leaves an empty slot instead of a broken-image glyph */
  const hideBroken = (event: Event) => {
    if (event.target instanceof HTMLImageElement) event.target.style.visibility = "hidden";
  };

  /** Replays the CSS enter animation of a part whose content changed */
  /** The width in the button's own pixels – a zoomed parent or button (as on the docs stage) doesn't stretch the glide */
  const widthOf = (el: HTMLElement) => el.getBoundingClientRect().width / (el.currentCSSZoom || 1);

  const replay = (el: Element | null) => {
    for (const animation of el?.getAnimations() ?? []) {
      animation.cancel();
      animation.play();
    }
  };
</script>

<script lang="ts">
  let {
    variant = "primary",
    size = "md",
    loading = false,
    icon,
    iconRight,
    children,
    class: className,
    disabled,
    onclick,
    onpointerenter,
    type = "button",
    ref = $bindable(null),
    ...rest
  }: ButtonProps = $props();

  // Unknown values fall back to the defaults instead of an unstyled button
  const tone = $derived(VARIANTS.includes(variant) ? variant : "primary");
  const scale = $derived(SIZES.includes(size) ? size : "md");
  const iconOnly = $derived(!children && Boolean(icon || iconRight));
  // Swapping the icon snippet, or the spinner in for it, remounts that part, which replays its enter animation
  const iconKey = $derived(loading && icon ? "spinner" : icon);

  let label: HTMLSpanElement | null = $state(null);
  // The shimmer copies the label, so it only works on plain text
  let text: string | undefined = $state();
  let ready = $state(false);

  const readText = () => (label && label.children.length === 0 ? (label.textContent ?? "") : undefined);

  // Morph: when label or icon change, the width glides to its new size and the new content blurs in.
  // Nothing animates on the first render.
  $effect(() => {
    const el = ref;
    if (!el) return;
    ready = true;
    text = readText();
    let lastWidth = widthOf(el);
    let glide: Animation | undefined;
    // The width before a change: kept current as fonts load or the layout changes, but not mid-glide
    const resize = new ResizeObserver(() => {
      if (glide?.playState !== "running") lastWidth = widthOf(el);
    });
    // Runs once Svelte has applied a change, before the next paint
    const observer = new MutationObserver(() => {
      const width = widthOf(el);
      const from = lastWidth;
      lastWidth = width;
      const next = readText();
      if (next !== text) {
        text = next;
        replay(label);
      }
      if (!from || Math.abs(from - width) < 0.5) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      glide = el.animate([{ width: `${from}px` }, { width: `${width}px` }], {
        duration: 480,
        easing: "cubic-bezier(0.25, 1, 0.5, 1)",
      });
    });
    resize.observe(el);
    observer.observe(el, { childList: true, subtree: true, characterData: true });
    return () => {
      resize.disconnect();
      observer.disconnect();
    };
  });
</script>

<button
  bind:this={ref}
  {type}
  class={["ui-buttonc", className]}
  data-variant={tone}
  data-size={scale}
  data-loading={loading || undefined}
  data-icon-only={iconOnly || undefined}
  data-icon-left={(!iconOnly && Boolean(icon)) || undefined}
  data-icon-right={(!iconOnly && Boolean(iconRight)) || undefined}
  data-ready={ready || undefined}
  {disabled}
  aria-busy={loading || undefined}
  aria-disabled={loading || undefined}
  onclick={(event) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onclick?.(event);
  }}
  onpointerenter={(event) => {
    // A label cut short shows its full text on hover
    if (label && text && !rest.title) label.title = label.scrollWidth > label.clientWidth + 1 ? text : "";
    onpointerenter?.(event);
  }}
  {...rest}
>
  {#if icon}
    {#key iconKey}
      <span class="ui-buttonc__icon" aria-hidden="true" onerrorcapture={hideBroken}>
        {#if loading}
          <svg
            class="ui-buttonc__spinner"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <circle cx="12" cy="12" r="8.5" opacity="0.2" />
            <path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" />
          </svg>
        {:else}
          {@render icon()}
        {/if}
      </span>
    {/key}
  {/if}
  {#if children}
    <span class="ui-buttonc__label" data-text={text} dir="auto" bind:this={label}>{@render children()}</span>
  {/if}
  {#if iconRight}
    {#key iconRight}
      <span class="ui-buttonc__icon" aria-hidden="true" onerrorcapture={hideBroken}>
        {@render iconRight()}
      </span>
    {/key}
  {/if}
</button>

<style>:global {
/* Colors and motion as variables – override them on .ui-buttonc (see Theming in the docs) */
.ui-buttonc {
  --ui-btnc-title: var(--sb-main, #000);
  --ui-btnc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-btnc-muted: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-btnc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-btnc-solid: var(--sb-primary, rgba(1, 1, 1, 0.88));
  --ui-btnc-solid-hover: rgba(0, 0, 0, 0.8);
  --ui-btnc-on-solid: var(--sb-on-primary, #fcfcfc);
  --ui-btnc-surface: var(--sb-surface, #fefefe);
  --ui-btnc-shadow: 0 0 0 0.5px var(--sb-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-btnc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 3px 0 rgba(0, 0, 0, 0.07);
  --ui-btnc-wash: rgba(0, 0, 0, 0.03);
  --ui-btnc-danger: var(--sb-danger, #c5300b);
  --ui-btnc-danger-bg: color-mix(in srgb, var(--sb-red, #ef4636) 8%, transparent);
  --ui-btnc-danger-bg-hover: color-mix(in srgb, var(--sb-red, #ef4636) 12%, transparent);
  --ui-btnc-shine: rgba(255, 255, 255, 0.82);
  --ui-btnc-shine-on-solid: #ffffff;
  --ui-btnc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-btnc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ui-btnc-load: 650ms;

  --h: 28px;
  --px: 10px;
  --gap: 6px;
  --fs: 13px;
  --lh: 20px;
  --icon: 16px;
  --radius: var(--sb-radius, 6px);

  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--gap);
  box-sizing: border-box;
  height: var(--h);
  padding: 0 var(--px);
  margin: 0;
  border: 0;
  border-radius: var(--radius);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: var(--fs);
  font-weight: 500;
  line-height: var(--lh);
  letter-spacing: 0;
  max-width: 100%;
  min-width: 0;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  -webkit-font-smoothing: antialiased;
  transition:
    background-color 140ms ease,
    color 140ms ease,
    box-shadow 140ms ease,
    transform 160ms var(--ui-btnc-ease),
    opacity 140ms ease;
}

/* Sizes: 24 · 28 · 32 high (taller on touch screens, see below) */
.ui-buttonc[data-size="sm"] {
  --h: 24px;
  --px: 8px;
  --gap: 4px;
  --fs: 12px;
  --lh: 16px;
  --icon: 14px;
  --radius: var(--sb-radius, 6px);
}
.ui-buttonc[data-size="lg"] {
  --h: 32px;
  --px: 12px;
  --gap: 6px;
  --fs: 13px;
  --icon: 16px;
  --radius: var(--sb-radius, 6px);
}
/* Touch screens: every size grows to a comfortable tap height – 32 · 34 · 36 – the look stays the same */
@media (pointer: coarse) {
  .ui-buttonc[data-size="sm"] { --h: 32px; }
  .ui-buttonc[data-size="md"] { --h: 34px; }
  .ui-buttonc[data-size="lg"] { --h: 36px; }
}
/* An icon sits closer to the edge than the text, so both look evenly spaced */
.ui-buttonc[data-icon-left] {
  padding-left: calc(var(--px) - 2px);
}
.ui-buttonc[data-icon-right] {
  padding-right: calc(var(--px) - 2px);
}
.ui-buttonc[data-icon-only] {
  width: var(--h);
  padding: 0;
}

/* primary: a dark chip */
.ui-buttonc[data-variant="primary"] {
  background: var(--ui-btnc-solid);
  color: var(--ui-btnc-on-solid);
}
.ui-buttonc[data-variant="primary"]:hover:not(:disabled) {
  background: var(--ui-btnc-solid-hover);
}

/* secondary: white with the card's hairline shadow */
.ui-buttonc[data-variant="secondary"] {
  background: var(--ui-btnc-surface);
  color: var(--ui-btnc-title);
  box-shadow: var(--ui-btnc-shadow);
}
.ui-buttonc[data-variant="secondary"] .ui-buttonc__icon {
  color: var(--ui-btnc-icon);
}
.ui-buttonc[data-variant="secondary"]:hover:not(:disabled) {
  box-shadow: var(--ui-btnc-shadow-hover);
}

/* ghost: a muted label, a soft wash appears on hover */
.ui-buttonc[data-variant="ghost"] {
  background: transparent;
  color: var(--ui-btnc-muted);
}
.ui-buttonc[data-variant="ghost"] .ui-buttonc__icon {
  color: var(--ui-btnc-icon);
}
.ui-buttonc[data-variant="ghost"]:hover:not(:disabled) {
  background: var(--ui-btnc-wash);
  color: var(--ui-btnc-ink);
}
.ui-buttonc[data-variant="ghost"]:hover:not(:disabled) .ui-buttonc__icon {
  color: var(--ui-btnc-ink);
}

/* destructive: red label on a minimal red fill, no stroke */
.ui-buttonc[data-variant="destructive"] {
  background: var(--ui-btnc-danger-bg);
  color: var(--ui-btnc-danger);
}
.ui-buttonc[data-variant="destructive"]:hover:not(:disabled) {
  background: var(--ui-btnc-danger-bg-hover);
}

.ui-buttonc .ui-buttonc__icon {
  transition: color 140ms ease;
}
.ui-buttonc:active:not(:disabled):not([data-loading]) {
  transform: scale(0.97);
}
.ui-buttonc:focus-visible {
  outline: 2px solid var(--ui-btnc-focus);
  outline-offset: 2px;
}
.ui-buttonc:disabled {
  opacity: 0.4;
  cursor: default;
}
.ui-buttonc[data-loading] {
  cursor: default;
}

.ui-buttonc__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: var(--icon);
  height: var(--icon);
}
.ui-buttonc__icon {
  overflow: hidden;
}
.ui-buttonc__icon > svg,
.ui-buttonc__icon > img {
  display: block;
  width: 100%;
  height: 100%;
}
.ui-buttonc__icon > img {
  object-fit: contain;
}

/* Morph: the button clips while its width glides; changed parts blur in */
.ui-buttonc {
  overflow: clip;
}
.ui-buttonc[data-ready] .ui-buttonc__label {
  animation: ui-buttonc-label-in 480ms cubic-bezier(0.25, 1, 0.5, 1) both;
}
.ui-buttonc[data-ready] .ui-buttonc__icon {
  animation: ui-buttonc-icon-in 520ms cubic-bezier(0.25, 1, 0.5, 1) both;
}

/* Loading: a light band sweeps across a copy of the dimmed label */
/* A label too long for its parent ends in "…" – the full text shows on hover */
.ui-buttonc__label {
  position: relative;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ui-buttonc__label::after {
  content: attr(data-text);
  content: attr(data-text) / "";
  position: absolute;
  inset: 0;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(90deg, transparent 38%, var(--ui-btnc-shine) 50%, transparent 62%) 100% 0 / 300% 100%
    no-repeat;
  -webkit-background-clip: text;
  background-clip: text;
  opacity: 0;
  pointer-events: none;
}
.ui-buttonc[data-variant="primary"] .ui-buttonc__label::after {
  --ui-btnc-shine: var(--ui-btnc-shine-on-solid);
}
.ui-buttonc[data-loading] .ui-buttonc__label {
  color: color-mix(in srgb, currentColor 50%, transparent);
}
.ui-buttonc[data-loading] .ui-buttonc__label::after {
  opacity: 1;
  animation: ui-buttonc-sweep calc(var(--ui-btnc-load) * 1.6) linear infinite;
}
.ui-buttonc__spinner {
  animation: ui-buttonc-spin 900ms linear infinite;
}

@keyframes ui-buttonc-label-in {
  from {
    opacity: 0;
    filter: blur(3px);
    transform: translateY(25%);
  }
}
@keyframes ui-buttonc-icon-in {
  from {
    opacity: 0;
    filter: blur(2px);
    transform: scale(0.7);
  }
}

@keyframes ui-buttonc-spin {
  to {
    transform: rotate(1turn);
  }
}

@keyframes ui-buttonc-sweep {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: 0% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-buttonc[data-ready] .ui-buttonc__label,
  .ui-buttonc[data-ready] .ui-buttonc__icon {
    animation: none;
  }
  .ui-buttonc {
    transition-duration: 1ms;
  }
  .ui-buttonc[data-loading] .ui-buttonc__label::after {
    animation: none;
    opacity: 0;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-buttonc {
  /* primary inverts: a light chip with dark text */
  --ui-btnc-solid: var(--sb-primary, rgba(254, 254, 254, 0.9));
  --ui-btnc-solid-hover: rgba(255, 255, 255, 0.82);
  --ui-btnc-on-solid: var(--sb-on-primary, #18181a);
  --ui-btnc-shine-on-solid: #ffffff;

  --ui-btnc-title: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-btnc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-btnc-muted: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-btnc-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-btnc-surface: var(--sb-surface, #1e1e20);
  --ui-btnc-shadow: 0 0 0 0.5px var(--sb-border, rgba(255, 255, 255, 0.1)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-btnc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.16)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-btnc-wash: rgba(255, 255, 255, 0.06);
  --ui-btnc-danger: var(--sb-danger, #fd8b78);
  --ui-btnc-danger-bg: color-mix(in srgb, var(--sb-red, #fe6a60) 14%, transparent);
  --ui-btnc-danger-bg-hover: color-mix(in srgb, var(--sb-red, #fe6a60) 20%, transparent);
  --ui-btnc-shine: #ffffff;
  --ui-btnc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}

/* Hover of the primary button follows its fill – also a brand color from --sb-primary. Browsers without
   color-mix() (Safari before 16.2) keep the fixed hover above */
@supports (color: color-mix(in srgb, red 50%, transparent)) {
  .ui-buttonc {
    --ui-btnc-solid-hover: color-mix(in srgb, var(--ui-btnc-solid) 91%, transparent);
  }
}
}</style>
