<script lang="ts">
/** An icon from Hugeicons (e.g. `import { Plug01Icon } from "@hugeicons/core-free-icons"`) – drawn inline */
export type HugeIcon = readonly (readonly [
  string,
  { readonly [key: string]: string | number },
])[]

/** The default glyph: a file – Hugeicons Free (MIT, © Hugeicons, hugeicons.com) */
const line = {
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  strokeWidth: "1.5",
}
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
]
</script>

<script setup lang="ts">
/*
 * Empty State – a single self-contained component, clean style.
 * What a list, table or panel shows while there is nothing in it: an icon on a soft tile, a title, one line on what
 * will show up here, and a button for the first step. Framed in a quiet drop area, or bare inside a panel.
 * The title and text are props or the #title and #text slots, the first step goes in the #action slot, and the
 * glyph is a Hugeicons icon object in `icon` or any element in the #icon slot.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import type { VNode } from "vue"

const props = withDefaults(
  defineProps<{
    /** What's empty, e.g. "No schedules yet" – or the #title slot */
    title?: string
    /** One line on what will show up here, or how to get there – or the #text slot */
    text?: string
    /** The glyph on the tile as a Hugeicons icon object – for any other element use the #icon slot. Defaults to a file; null shows no tile */
    icon?: HugeIcon | null
    /** Without the frame – for a panel or page where it is the only content */
    bare?: boolean
    /** Fills its parent's height and centres itself in it – for a list or table area that keeps its size */
    tall?: boolean
  }>(),
  { title: undefined, text: undefined, icon: () => FILE }
)

const slots = defineSlots<{
  title?: () => VNode[]
  text?: () => VNode[]
  /** The first step – usually a small secondary Button; several buttons sit in a row */
  action?: () => VNode[]
  /** Any element as the glyph, e.g. an inline SVG */
  icon?: () => VNode[]
}>()

const STROKE = 1.9

/** A Hugeicons part's attributes as SVG attributes, drawn at the empty state's stroke */
function svgAttrs(attrs: HugeIcon[number][1]) {
  const out: Record<string, string | number> = {}
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "key") continue
    out[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] =
      name === "strokeWidth" ? STROKE : value
  }
  return out
}
</script>

<template>
  <div
    class="ui-estc"
    :data-bare="bare || undefined"
    :data-tall="tall || undefined"
  >
    <!-- :icon="null" without an #icon slot: no tile at all, the title moves up -->
    <span v-if="slots.icon || props.icon" class="ui-estc__icon" aria-hidden="true">
      <slot name="icon">
        <svg viewBox="0 0 24 24" fill="none" focusable="false">
          <component
            :is="tag"
            v-for="([tag, attrs], i) in props.icon!"
            :key="String(attrs.key ?? i)"
            v-bind="svgAttrs(attrs)"
          />
        </svg>
      </slot>
    </span>
    <p class="ui-estc__title"><slot name="title">{{ title }}</slot></p>
    <p v-if="slots.text || text != null" class="ui-estc__text">
      <slot name="text">{{ text }}</slot>
    </p>
    <div v-if="slots.action" class="ui-estc__action"><slot name="action" /></div>
  </div>
</template>

<style>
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
</style>
