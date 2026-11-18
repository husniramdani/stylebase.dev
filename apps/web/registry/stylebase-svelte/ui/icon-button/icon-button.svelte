<!--
  Icon Button – a self-contained Svelte 5 component, clean style.
  A square button that is only an icon: quiet ghost, a white tool with a hairline shadow, or a dark chip. It can stay
  pressed (a toggle), and its label is both the accessible name and the tooltip.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  /** An icon from Hugeicons (e.g. `import { Search01Icon } from "@hugeicons/core-free-icons"`) – drawn inline */
  export type HugeIcon = readonly (readonly [string, { readonly [key: string]: string | number }])[];

  export type IconButtonProps = Omit<HTMLButtonAttributes, "children"> & {
    /** The glyph: a snippet (an inline SVG) or a Hugeicons icon object */
    icon: Snippet | HugeIcon;
    /** What the button does – read out by screen readers and shown as the tooltip */
    label: string;
    /** ghost: just the icon, a soft wash on hover · secondary: white with a hairline shadow · primary: a dark chip */
    variant?: "ghost" | "secondary" | "primary";
    /** sm: 24 × 24 · md: 28 × 28 – the hit area grows on touch screens */
    size?: "sm" | "md";
    /** Makes it a toggle: true or false sets aria-pressed and keeps it looking pressed while true */
    pressed?: boolean;
    /** The underlying <button>, for focus or measuring */
    ref?: HTMLButtonElement | null;
  };

  const VARIANTS = ["ghost", "secondary", "primary"];
  const STROKE = 1.9;

  const isHugeIcon = (icon: unknown): icon is HugeIcon =>
    Array.isArray(icon) &&
    icon.length > 0 &&
    icon.every((part) => Array.isArray(part) && typeof part[0] === "string");

  // Hugeicons objects use React's prop names (strokeWidth); the DOM wants the SVG attribute names (stroke-width)
  const CAMEL = new Set(["viewBox", "pathLength", "preserveAspectRatio", "gradientUnits", "gradientTransform"]);
  /** One part's attributes, with any stroke width set to the button's own */
  const attributesOf = (attrs: { readonly [key: string]: string | number }) =>
    Object.fromEntries(
      Object.entries(attrs)
        .filter(([name]) => name !== "key")
        .map(([name, value]) => [
          CAMEL.has(name) ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
          name === "strokeWidth" ? STROKE : value,
        ]),
    );
</script>

<script lang="ts">
  let {
    icon,
    label,
    variant = "ghost",
    size = "md",
    pressed,
    title,
    class: className,
    type = "button",
    ref = $bindable(null),
    ...rest
  }: IconButtonProps = $props();

  // Unknown values fall back to the defaults instead of an unstyled button
  const tone = $derived(VARIANTS.includes(variant) ? variant : "ghost");
  const scale = $derived(size === "sm" ? "sm" : "md");
</script>

<!-- The label doubles as the tooltip; pass title="" to leave it out -->
<button
  bind:this={ref}
  {type}
  class={["ui-icbc", className]}
  data-variant={tone}
  data-size={scale}
  aria-label={label}
  title={title ?? label}
  aria-pressed={pressed}
  {...rest}
>
  <span class="ui-icbc__icon" aria-hidden="true">
    <!-- A Hugeicons icon object is drawn as an inline SVG at the button's stroke; a snippet is shown as it is -->
    {#if isHugeIcon(icon)}
      <svg viewBox="0 0 24 24" fill="none" focusable="false">
        {#each icon as [tag, attrs], i (i)}
          <svelte:element this={tag} {...attributesOf(attrs)} />
        {/each}
      </svg>
    {:else if typeof icon === "function"}
      {@render icon()}
    {/if}
  </span>
</button>

<style>:global {
/* Colors as variables – override them on .ui-icbc (see Theming in the docs) */
.ui-icbc {
  --ui-icbc-icon: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-icbc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-icbc-wash: rgba(0, 0, 0, 0.04);
  --ui-icbc-pressed: var(--sb-subtle, rgba(0, 0, 0, 0.06));
  --ui-icbc-surface: var(--sb-surface, #fefefe);
  --ui-icbc-shadow: 0 0 0 0.5px var(--sb-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-icbc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 2px 6px -1px rgba(0, 0, 0, 0.08), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-icbc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-icbc-solid: var(--sb-primary, rgba(1, 1, 1, 0.88));
  --ui-icbc-solid-hover: rgba(0, 0, 0, 0.8);
  --ui-icbc-on-solid: var(--sb-on-primary, #fcfcfc);
  --ui-icbc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-icbc-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --size: 28px;
  --icon: 15px;
  --radius: var(--sb-radius, 6px);

  position: relative;
  display: inline-grid;
  place-items: center;
  flex: none;
  box-sizing: border-box;
  width: var(--size);
  height: var(--size);
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: var(--radius);
  background: transparent;
  color: var(--ui-icbc-icon);
  font: inherit;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 140ms ease,
    color 140ms ease,
    box-shadow 140ms ease,
    transform 160ms var(--ui-icbc-ease),
    opacity 140ms ease;
}
.ui-icbc[data-size="sm"] {
  --size: 24px;
  --icon: 14px;
}

.ui-icbc__icon {
  display: grid;
  place-items: center;
  width: var(--icon);
  height: var(--icon);
  pointer-events: none;
}
.ui-icbc__icon > svg,
.ui-icbc__icon > img {
  display: block;
  width: 100%;
  height: 100%;
}

/* ghost: just the icon, a soft wash on hover */
.ui-icbc[data-variant="ghost"]:hover:not(:disabled) {
  background: var(--ui-icbc-wash);
  color: var(--ui-icbc-ink);
}
.ui-icbc[data-variant="ghost"][aria-pressed="true"] {
  background: var(--ui-icbc-pressed);
  color: var(--ui-icbc-ink);
}

/* secondary: the white tool with the card's hairline shadow */
.ui-icbc[data-variant="secondary"] {
  background: var(--ui-icbc-surface);
  box-shadow: var(--ui-icbc-shadow);
}
.ui-icbc[data-variant="secondary"]:hover:not(:disabled) {
  box-shadow: var(--ui-icbc-shadow-hover);
  color: var(--ui-icbc-ink);
}
/* Pressed sinks into a gray fill with only the hairline left */
.ui-icbc[data-variant="secondary"][aria-pressed="true"] {
  background: var(--ui-icbc-pressed);
  box-shadow: inset 0 0 0 0.5px var(--ui-icbc-line);
  color: var(--ui-icbc-ink);
}

/* primary: a dark chip */
.ui-icbc[data-variant="primary"] {
  background: var(--ui-icbc-solid);
  color: var(--ui-icbc-on-solid);
}
.ui-icbc[data-variant="primary"]:hover:not(:disabled) {
  background: var(--ui-icbc-solid-hover);
}

.ui-icbc:active:not(:disabled) {
  transform: scale(0.94);
}
.ui-icbc:focus-visible {
  outline: 2px solid var(--ui-icbc-focus);
  outline-offset: 2px;
}
.ui-icbc:disabled {
  opacity: 0.4;
  cursor: default;
}

/* Touch screens: the look stays, an invisible ring around it takes the tap (36 × 36 at least) */
@media (pointer: coarse) {
  .ui-icbc::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
  .ui-icbc[data-size="sm"]::after {
    inset: -6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ui-icbc {
    transition-duration: 1ms;
  }
  .ui-icbc:active:not(:disabled) {
    transform: none;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-icbc {
  --ui-icbc-icon: var(--sb-muted, rgba(255, 255, 255, 0.45));
  --ui-icbc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-icbc-wash: rgba(255, 255, 255, 0.06);
  --ui-icbc-pressed: var(--sb-subtle, rgba(255, 255, 255, 0.09));
  --ui-icbc-surface: var(--sb-surface, #1b1b1e);
  --ui-icbc-shadow: 0 0 0 0.5px var(--sb-border, rgba(255, 255, 255, 0.1)), 0 1px 2px rgba(0, 0, 0, 0.4);
  --ui-icbc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.16)), 0 2px 6px rgba(0, 0, 0, 0.4);
  --ui-icbc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-icbc-solid: var(--sb-primary, rgba(254, 254, 254, 0.9));
  --ui-icbc-solid-hover: rgba(255, 255, 255, 0.82);
  --ui-icbc-on-solid: var(--sb-on-primary, #18181a);
  --ui-icbc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}

/* Hover of the dark chip follows its fill – also a brand color from --sb-primary */
@supports (color: color-mix(in srgb, red 50%, transparent)) {
  .ui-icbc {
    --ui-icbc-solid-hover: color-mix(in srgb, var(--ui-icbc-solid) 91%, transparent);
  }
}
}</style>
