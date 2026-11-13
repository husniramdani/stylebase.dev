<!--
  Skeleton – a self-contained Svelte 5 component, clean style.
  Skeleton: a gray shape that stands in for text, an avatar or a button while the data loads; a soft sheen sweeps
  across it, every skeleton in step. Give it the size of what it replaces – with `line` it sits in a box one text line
  tall, so a row keeps its height when the words land. Loading (loading.svelte): wraps the skeletons of one area, tells
  screen readers it is busy and fades them in a beat late, so a fast load never flashes them.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  type Length = number | string;

  export type SkeletonProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
    /** px or any CSS length */
    width?: Length;
    /** The shape's own height – px or any CSS length */
    height?: Length;
    /** Corner radius – px, "50%" for a circle */
    radius?: Length;
    /**
     * Sits the shape in a box as tall as the text line it replaces (true = 1lh, or a length), centered in it –
     * a 10px bar in a 20px line, so the row is exactly as tall as it will be with text
     */
    line?: boolean | Length;
    /** The outer <span> – the line box with `line`, else the shape */
    ref?: HTMLSpanElement | null;
  };

  /** Inline style declarations, numbers in px, empty values left out – then the caller's own style, which wins */
  const styles = (declarations: [string, Length | undefined][], extra?: string | null) =>
    [
      ...declarations
        .filter(([, value]) => value != null && value !== "")
        .map(([name, value]) => `${name}: ${typeof value === "number" && value !== 0 ? `${value}px` : value};`),
      extra,
    ]
      .filter(Boolean)
      .join(" ") || undefined;
</script>

<script lang="ts">
  let {
    width = "100%",
    height = 12,
    radius,
    line,
    class: className,
    style,
    ref = $bindable(null),
    ...rest
  }: SkeletonProps = $props();

  const barStyle = $derived(
    styles(
      [
        ["width", width],
        ["height", height],
        ["border-radius", radius],
      ],
      line ? null : style
    )
  );
</script>

{#if line}
  <span
    bind:this={ref}
    {...rest}
    class={["ui-sklc__line", className]}
    style={styles([["height", line === true ? "1lh" : line]], style)}
    aria-hidden="true"
  >
    <span class="ui-sklc" style={barStyle} aria-hidden="true"></span>
  </span>
{:else}
  <span bind:this={ref} {...rest} class={["ui-sklc", className]} style={barStyle} aria-hidden="true"></span>
{/if}

<style>:global {
/* Colors and motion as variables – override them on .ui-sklc (see Theming in the docs) */
.ui-sklc {
  --ui-sklc-fill: rgba(0, 0, 0, 0.06);
  --ui-sklc-sheen: rgba(255, 255, 255, 0.7);
  --ui-sklc-speed: 1.6s;
  --ui-sklc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));

  position: relative;
  display: block;
  flex: none;
  box-sizing: border-box;
  max-width: 100%;
  overflow: hidden;
  border-radius: var(--sb-radius-sm, 6px);
  background: var(--ui-sklc-fill);
}
/* The sheen: every skeleton sweeps at the same time, so a whole list breathes as one */
.ui-sklc::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent, var(--ui-sklc-sheen), transparent);
  translate: -100% 0;
  animation: ui-sklc-sweep var(--ui-sklc-speed) var(--ui-sklc-ease) infinite;
}
@keyframes ui-sklc-sweep { 60%, 100% { translate: 100% 0; } }

/* line: a box one text line tall, the shape centered in it */
.ui-sklc__line { display: flex; align-items: center; min-width: 0; max-width: 100%; }

/* The wrapper fades in a beat late – a load under 150ms never shows the skeletons at all */
.ui-sklc-loading { --ui-sklc-delay: 150ms; animation: ui-sklc-in 300ms ease var(--ui-sklc-delay) both; }
@keyframes ui-sklc-in { from { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .ui-sklc::after { display: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-sklc {
  --ui-sklc-fill: rgba(255, 255, 255, 0.09);
  --ui-sklc-sheen: rgba(255, 255, 255, 0.06);
}
}</style>
