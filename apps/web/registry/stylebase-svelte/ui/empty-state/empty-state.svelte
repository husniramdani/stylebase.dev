<!--
  Empty State – a self-contained Svelte 5 component, clean style.
  What a list, table or panel shows while there is nothing in it: an icon on a soft tile, a title, one line on what
  will show up here, and a button for the first step. Framed in a quiet drop area, or bare inside a panel.
  The styles live in the style block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  /** An icon from Hugeicons (e.g. `import { Plug01Icon } from "@hugeicons/core-free-icons"`) – drawn inline */
  export type HugeIcon = readonly (readonly [string, { readonly [key: string]: string | number }])[];

  export type EmptyStateProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
    /** What's empty, e.g. "No schedules yet" */
    title: string | Snippet;
    /** One line on what will show up here, or how to get there */
    text?: string | Snippet;
    /** The first step – usually a small secondary Button; several buttons sit in a row */
    action?: Snippet;
    /** The glyph on the tile: a snippet (an inline SVG) or a Hugeicons icon object. Defaults to a file; null shows no tile */
    icon?: Snippet | HugeIcon | null;
    /** Without the frame – for a panel or page where it is the only content */
    bare?: boolean;
    /** Fills its parent's height and centres itself in it – for a list or table area that keeps its size */
    tall?: boolean;
    /** The outer <div> */
    ref?: HTMLDivElement | null;
  };

  const isHugeIcon = (icon: unknown): icon is HugeIcon =>
    Array.isArray(icon) && icon.length > 0 && icon.every((part) => Array.isArray(part) && typeof part[0] === "string");

  // Hugeicons objects use React's prop names (strokeWidth); the DOM wants the SVG attribute names (stroke-width)
  const CAMEL = new Set(["viewBox", "pathLength", "preserveAspectRatio", "gradientUnits", "gradientTransform"]);
  const STROKE = 1.9;
  /** One part's attributes, as SVG attributes – a stroke is drawn at STROKE */
  const attributesOf = (attrs: { readonly [key: string]: string | number }) =>
    Object.fromEntries(
      Object.entries(attrs)
        .filter(([name]) => name !== "key")
        .map(([name, value]) => [
          CAMEL.has(name) ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
          name === "strokeWidth" ? STROKE : value,
        ]),
    );

  /** The default glyph: a file – Hugeicons Free (MIT, © Hugeicons, hugeicons.com) */
  const line = {
    stroke: "currentColor",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: "1.5",
  };
  const FILE: HugeIcon = [
    ["path", { d: "M8 17H16", ...line }],
    ["path", { d: "M8 13H12", ...line }],
    [
      "path",
      {
        d: "M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z",
        ...line,
      },
    ],
  ];
</script>

<script lang="ts">
  let {
    title,
    text,
    action,
    icon = FILE,
    bare,
    tall,
    class: className,
    ref = $bindable(null),
    ...rest
  }: EmptyStateProps = $props();
</script>

{#snippet node(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

<div
  bind:this={ref}
  class={["ui-estc", className]}
  data-bare={bare || undefined}
  data-tall={tall || undefined}
  {...rest}
>
  <!-- icon={null}: no tile at all, the title moves up -->
  {#if icon != null}
    <span class="ui-estc__icon" aria-hidden="true">
      {#if isHugeIcon(icon)}
        <!-- A Hugeicons icon object is drawn as an inline SVG; a snippet is shown as it is -->
        <svg viewBox="0 0 24 24" fill="none" focusable="false">
          {#each icon as [tag, attrs], i (attrs.key ?? i)}
            <svelte:element this={tag} {...attributesOf(attrs)} />
          {/each}
        </svg>
      {:else if typeof icon === "function"}
        {@render icon()}
      {/if}
    </span>
  {/if}
  <p class="ui-estc__title">{@render node(title)}</p>
  {#if text != null}
    <p class="ui-estc__text">{@render node(text)}</p>
  {/if}
  {#if action}
    <div class="ui-estc__action">{@render action()}</div>
  {/if}
</div>

<style>:global {
/* Colors as variables – override them on .ui-estc (see Theming in the docs) */
.ui-estc {
  --ui-estc-title: var(--sb-main, #000000);
  --ui-estc-text: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-estc-icon: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-estc-tile: var(--sb-subtle, rgba(0, 0, 0, 0.04));
  --ui-estc-frame: rgba(0, 0, 0, 0.02);
  --ui-estc-line: var(--sb-border, rgba(0, 0, 0, 0.06));

  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  min-width: 0;
  padding: 48px 24px 52px;
  border-radius: calc(var(--sb-radius-lg, 10px) + 2px);
  background: var(--ui-estc-frame);
  box-shadow: inset 0 0 0 0.5px var(--ui-estc-line);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  text-align: center;
  -webkit-font-smoothing: antialiased;
}
/* bare: no frame – the panel or page around it is the frame */
.ui-estc[data-bare] {
  padding: 0;
  background: none;
  box-shadow: none;
}
/* tall: fills its parent's height, the content in the middle */
.ui-estc[data-tall] {
  justify-content: center;
  min-height: 100%;
}

.ui-estc__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: 11px;
  background: var(--ui-estc-tile);
  color: var(--ui-estc-icon);
}
.ui-estc__icon > svg,
.ui-estc__icon > img {
  display: block;
  width: 18px;
  height: 18px;
}
.ui-estc__title {
  max-width: 100%;
  margin: 0;
  font-weight: 500;
  color: var(--ui-estc-title);
  overflow-wrap: anywhere;
}
.ui-estc__icon + .ui-estc__title { margin-top: 16px; }
.ui-estc__text {
  max-width: 430px;
  margin: 4px 0 0;
  color: var(--ui-estc-text);
  text-wrap: balance;
  overflow-wrap: anywhere;
}
.ui-estc__action {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 18px;
}

/* Small screens: a tighter frame */
@media (max-width: 560px) {
  .ui-estc:not([data-bare]) {
    padding: 36px 18px 40px;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-estc {
  --ui-estc-title: var(--sb-main, #ffffff);
  --ui-estc-text: var(--sb-muted, rgba(255, 255, 255, 0.45));
  --ui-estc-icon: var(--sb-muted, rgba(255, 255, 255, 0.45));
  --ui-estc-tile: var(--sb-subtle, rgba(255, 255, 255, 0.06));
  --ui-estc-frame: rgba(255, 255, 255, 0.03);
  --ui-estc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
}
}</style>
