<!--
  Loading – part of Skeleton (skeleton.svelte), clean style.
  Wraps the skeletons that stand in for one area: role="status" with aria-busy, and a fade-in after 150ms.
  Give it the real layout's class, so the grid or list is the same one the data fills.
  It carries the same styles as Skeleton, so it works on its own too.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type LoadingProps = Omit<HTMLAttributes<HTMLDivElement>, "role"> & {
    /** What loads, for screen readers – "Loading runs" */
    label?: string;
    /** The wrapper <div> */
    ref?: HTMLDivElement | null;
  };
</script>

<script lang="ts">
  let { label = "Loading", class: className, children, ref = $bindable(null), ...rest }: LoadingProps = $props();
</script>

<div
  bind:this={ref}
  {...rest}
  class={["ui-sklc-loading", className]}
  role="status"
  aria-busy="true"
  aria-label={label}
>
  {@render children?.()}
</div>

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
