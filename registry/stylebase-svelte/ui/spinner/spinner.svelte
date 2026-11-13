<!--
  Spinner – a self-contained Svelte 5 component, clean style.
  A small arc turning on a faint ring, drawn in the text color (currentColor), for something that works right now:
  a run, a check, a connect. With `label` it is announced as a status; without it stays silent next to text that
  already says what happens. Size it with `size`, color it with `color` on it or any parent.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { SVGAttributes } from "svelte/elements";

  export type SpinnerProps = Omit<SVGAttributes<SVGSVGElement>, "children" | "width" | "height" | "viewBox"> & {
    /** Width and height in px */
    size?: number;
    /** Announced to screen readers as a status – leave it out when text next to it already says what happens */
    label?: string;
    /** The underlying <svg> */
    ref?: SVGSVGElement | null;
  };
</script>

<script lang="ts">
  let { size = 14, label, class: className, ref = $bindable(null), ...rest }: SpinnerProps = $props();
</script>

<svg
  bind:this={ref}
  {...rest}
  class={["ui-spnc", className]}
  viewBox="0 0 16 16"
  width={size}
  height={size}
  {...label ? { role: "status", "aria-label": label } : { "aria-hidden": "true" as const }}
>
  <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-width="1.8" />
  <path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
</svg>

<style>:global {
/* One turn every --ui-spnc-speed – override it on .ui-spnc (see Theming in the docs) */
.ui-spnc {
  --ui-spnc-speed: 800ms;
  display: inline-block;
  flex: none;
  vertical-align: middle;
  animation: ui-spnc-turn var(--ui-spnc-speed) linear infinite;
}
@keyframes ui-spnc-turn { to { rotate: 360deg; } }

/* Reduced motion: it still turns – it is the only sign that work goes on – but slowly */
@media (prefers-reduced-motion: reduce) {
  .ui-spnc { --ui-spnc-speed: 2400ms; }
}
}</style>
