<script lang="ts">
import type { Component } from "vue"

export type ProfileMenuItem = {
  id: string
  label: string
  /** An icon component, e.g. SettingsIcon from this folder or one from @lucide/vue */
  icon?: Component
  /** Small pill on the right, e.g. "New" */
  badge?: string
  onSelect?: () => void
}

export type ProfileSetup = {
  /** Steps finished so far */
  done: number
  total: number
  /** The next open step, shown as a shortcut under the bar */
  next?: string
  onContinue?: () => void
}
</script>

<script setup lang="ts">
/*
 * Profile Menu (Clean) – an account card with the signed-in user, menu actions and profile setup progress, in a single self-contained component.
 * Clean style: no tray – one white menu card with hairline shadows; the setup progress is its last row under a hairline.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import {
  computed,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  type FunctionalComponent,
  type VNode,
} from "vue"

import { AppsIcon, DocsIcon, LogoutIcon, SettingsIcon } from "./icons"

const props = withDefaults(
  defineProps<{
    name: string
    email: string
    items?: ProfileMenuItem[]
    /** Profile setup progress under the actions – leave it out to hide */
    setup?: ProfileSetup
  }>(),
  {
    items: () => [
      { id: "settings", label: "Settings", icon: SettingsIcon },
      { id: "docs", label: "Docs", icon: DocsIcon },
      { id: "apps", label: "Apps", icon: AppsIcon, badge: "New" },
      { id: "logout", label: "Logout", icon: LogoutIcon },
    ],
    setup: undefined,
  }
)

const slots = defineSlots<{
  /** Replaces the default avatar, e.g. an <img> */
  avatar?: () => VNode[]
}>()

// Counts get separators; anything that isn't a finite number reads as 0
const count = new Intl.NumberFormat("en")
const finite = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) ? n : 0

const listRef = ref<HTMLDivElement | null>(null)
// Gaps in the list are skipped, an image that fails to load falls back to the default avatar
const list = computed(() =>
  (Array.isArray(props.items) ? props.items : []).filter(
    (item): item is ProfileMenuItem => !!item && typeof item === "object"
  )
)
const broken = ref(false)
const shownName = computed(() =>
  typeof props.name === "string" ? props.name.trim() : ""
)

// The progress bar fills up once the card is on screen
const filled = ref(false)
const rootRef = ref<HTMLElement | null>(null)
let io: IntersectionObserver | null = null
onMounted(() => {
  const el = rootRef.value
  if (!el) return
  io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        filled.value = true
        io?.disconnect()
      }
    },
    { threshold: 0.3 }
  )
  io.observe(el)
})
onBeforeUnmount(() => io?.disconnect())

// One Tab stop for the menu: the action focused last, the first one to start with
const active = ref(0)
const tabStop = computed(() => Math.min(active.value, list.value.length - 1))

// Arrow keys move between the actions, like in a native menu
function onKey(e: KeyboardEvent) {
  const buttons = [
    ...(listRef.value?.querySelectorAll<HTMLButtonElement>("button") ?? []),
  ]
  const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
  const next =
    e.key === "ArrowDown"
      ? (i + 1) % buttons.length
      : e.key === "ArrowUp"
        ? (i - 1 + buttons.length) % buttons.length
        : e.key === "Home"
          ? 0
          : e.key === "End"
            ? buttons.length - 1
            : null
  if (next === null) return
  e.preventDefault()
  buttons[next]?.focus()
}

// The count and the next step as separate text nodes, the way React writes them, so the text is shaped the same
const SetupCount: FunctionalComponent<{ done: number; total: number }> = (p) =>
  h("span", { class: "ui-pmc__setup-count" }, [
    count.format(p.done),
    "/",
    count.format(p.total),
  ])
SetupCount.props = ["done", "total"]
const NextLabel: FunctionalComponent<{ next: string }> = (p) =>
  h("span", { class: "ui-pmc__next-label", dir: "auto", title: p.next }, [
    h("span", { class: "ui-pmc__next-hint" }, "Next:"),
    " ",
    p.next,
  ])
NextLabel.props = ["next"]

/** Compact setup progress as the last row of the card: count, bar and the next step on one line */
const progress = computed(() => {
  if (!props.setup) return null
  const total = Math.max(0, finite(props.setup.total))
  const done = Math.min(total, Math.max(0, finite(props.setup.done)))
  const ratio = total > 0 ? done / total : 0
  return {
    total,
    done,
    ratio,
    percent: Math.round(ratio * 100),
    open: !!props.setup.next && done < total,
  }
})
</script>

<template>
  <section ref="rootRef" class="ui-pmc" :data-filled="filled || undefined">
    <div class="ui-pmc__card">
      <header class="ui-pmc__user">
        <span class="ui-pmc__avatar" @error.capture="broken = true">
          <slot v-if="slots.avatar && !broken" name="avatar" />
          <!-- Default avatar: a person icon centered on a soft blue disc -->
          <svg v-else viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="20" fill="currentColor" opacity="0.1" />
            <circle cx="20" cy="16" r="4.75" fill="currentColor" />
            <path
              d="M11.5 28.25c.9-4 4.3-6.75 8.5-6.75s7.6 2.75 8.5 6.75c.15.7-.4 1.25-1.1 1.25H12.6c-.7 0-1.25-.55-1.1-1.25Z"
              fill="currentColor"
            />
          </svg>
        </span>
        <span class="ui-pmc__who">
          <span
            v-if="shownName"
            class="ui-pmc__name"
            dir="auto"
            :title="shownName"
            >{{ shownName }}</span
          >
          <span class="ui-pmc__email" dir="auto" :title="email">{{
            email
          }}</span>
        </span>
      </header>

      <div
        ref="listRef"
        class="ui-pmc__items"
        role="menu"
        aria-label="Account"
        @keydown="onKey"
      >
        <button
          v-for="(item, i) in list"
          :key="`${item.id}-${i}`"
          type="button"
          role="menuitem"
          class="ui-pmc__item"
          :tabindex="i === tabStop ? 0 : -1"
          @focus="active = i"
          @click="item.onSelect?.()"
        >
          <span class="ui-pmc__icon"
            ><component :is="item.icon" v-if="item.icon"
          /></span>
          <span class="ui-pmc__label" dir="auto" :title="item.label">{{
            item.label
          }}</span>
          <span
            v-if="item.badge"
            class="ui-pmc__badge"
            dir="auto"
            :title="item.badge"
            >{{ item.badge }}</span
          >
        </button>
      </div>

      <div v-if="setup && progress" class="ui-pmc__setup">
        <div class="ui-pmc__setup-head">
          <span class="ui-pmc__setup-title">Profile setup</span>
          <SetupCount :done="progress.done" :total="progress.total" />
        </div>
        <span
          class="ui-pmc__track"
          role="progressbar"
          aria-label="Profile setup"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="progress.percent"
        >
          <span
            class="ui-pmc__fill"
            :style="{ transform: `scaleX(${progress.ratio})` }"
          />
        </span>
        <button
          v-if="progress.open"
          type="button"
          class="ui-pmc__next"
          @click="setup.onContinue?.()"
        >
          <NextLabel :next="setup.next!" />
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.1"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </div>
  </section>
</template>

<style>
/* Colors and motion as variables – override them on .ui-pmc */
.ui-pmc {
  --ui-pmc-card: var(--sb-overlay, #ffffff);
  --ui-pmc-strong: var(--sb-ink, #000000);
  --ui-pmc-ink: var(--sb-ink, rgba(0, 0, 0, 0.88));
  --ui-pmc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-pmc-muted: var(--sb-muted, rgba(0, 0, 0, 0.45));
  --ui-pmc-faint: var(--sb-placeholder, rgba(0, 0, 0, 0.27));
  --ui-pmc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-pmc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-pmc-wash: var(--sb-subtle, rgba(0, 0, 0, 0.03));
  --ui-pmc-hover: var(--sb-subtle, rgba(0, 0, 0, 0.06));
  --ui-pmc-track: rgba(0, 0, 0, 0.06);
  --ui-pmc-accent: rgba(0, 96, 226, 0.765);
  --ui-pmc-focus: var(--sb-focus, rgba(0, 96, 226, 0.7));
  --ui-pmc-badge: #e12a1d;
  --ui-pmc-badge-wash: color-mix(in srgb, var(--sb-red, #f04438) 8%, transparent);
  /* Strokes are shadows: a 0.5px hairline plus a soft lift, like a popover */
  --ui-pmc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 12px 28px -10px rgba(0, 0, 0, 0.16), 0 1px 2px 0 rgba(0, 0, 0, 0.05));
  --ui-pmc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  box-sizing: border-box;
  container-type: inline-size;
  width: 100%;
  max-width: 260px;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--ui-pmc-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-pmc *, .ui-pmc *::before, .ui-pmc *::after { box-sizing: border-box; }
:where(.ui-pmc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; }
:where(.ui-pmc) svg { display: block; flex: none; }

/* One white menu card – the edge is a shadow, not a border */
.ui-pmc__card {
  padding: 4px;
  border-radius: var(--sb-radius-lg, 10px);
  background: var(--ui-pmc-card);
  box-shadow: var(--ui-pmc-shadow);
}

/* The signed-in user, separated from the actions by a hairline */
.ui-pmc__user {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 -4px 4px;
  padding: 8px 12px 10px;
  border-bottom: 0.5px solid var(--ui-pmc-line);
}
.ui-pmc__avatar {
  flex: none;
  width: 32px;
  height: 32px;
  overflow: hidden;
  border-radius: 50%;
  color: var(--ui-pmc-accent);
}
.ui-pmc__avatar > * { display: block; width: 100%; height: 100%; object-fit: cover; }
.ui-pmc__who { display: grid; min-width: 0; }
.ui-pmc__name {
  overflow: hidden;
  font-weight: 500;
  color: var(--ui-pmc-strong);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-pmc__email {
  overflow: hidden;
  font-size: 12px;
  line-height: 16px;
  color: var(--ui-pmc-muted);
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* Actions: quiet rows, a subtle fill on hover that fades out again */
/* The column may shrink, so long labels shorten instead of widening the card; a long list scrolls */
.ui-pmc__items { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; max-height: 320px; overflow-y: auto; overscroll-behavior: contain; }
.ui-pmc__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  color: var(--ui-pmc-ink);
  transition: background-color 140ms ease;
}
.ui-pmc__item:hover { background: var(--ui-pmc-hover); transition-duration: 60ms; }
.ui-pmc__item:focus-visible { background: var(--ui-pmc-hover); outline: none; }
.ui-pmc__item:active { background: rgba(0, 0, 0, 0.08); }

.ui-pmc__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--ui-pmc-icon);
  transition: color 140ms ease;
}
.ui-pmc__icon svg { width: 16px; height: 16px; }
.ui-pmc__icon svg * { vector-effect: non-scaling-stroke; }
.ui-pmc__item:hover .ui-pmc__icon,
.ui-pmc__item:focus-visible .ui-pmc__icon { color: var(--ui-pmc-ink); }

.ui-pmc__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-pmc__badge {
  flex: none;
  max-width: 50%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  padding: 0 6px;
  border-radius: var(--sb-radius-sm, 5px);
  background: var(--ui-pmc-badge-wash);
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  color: var(--ui-pmc-badge);
}

/* Profile setup: the last row of the card, under a hairline */
.ui-pmc__setup {
  margin: 4px -4px -4px;
  padding: 10px 12px 12px;
  border-top: 0.5px solid var(--ui-pmc-line);
}
.ui-pmc__setup:has(.ui-pmc__next) { padding-bottom: 6px; }
.ui-pmc__setup-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  line-height: 16px;
}
.ui-pmc__setup-title { color: var(--ui-pmc-text); font-weight: 500; }
.ui-pmc__setup-count { font-variant-numeric: tabular-nums; color: var(--ui-pmc-muted); }
.ui-pmc__track {
  display: block;
  height: 4px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 2px;
  background: var(--ui-pmc-track);
}
.ui-pmc__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--ui-pmc-accent);
  transform-origin: left center;
  scale: 0 1;
  transition: scale 900ms var(--ui-pmc-ease) 150ms;
}
.ui-pmc[data-filled] .ui-pmc__fill { scale: 1 1; }
.ui-pmc__next {
  display: flex;
  align-items: center;
  gap: 8px;
  width: calc(100% + 16px);
  height: 28px;
  margin: 6px -8px 0;
  padding: 0 8px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  color: var(--ui-pmc-ink);
  transition: background-color 140ms ease;
}
.ui-pmc__next:hover { background: var(--ui-pmc-wash); }
.ui-pmc__next:focus-visible { outline: 2px solid var(--ui-pmc-focus); outline-offset: 2px; }
.ui-pmc__next-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-pmc__next-hint { color: var(--ui-pmc-muted); }
.ui-pmc__next svg {
  width: 16px;
  height: 16px;
  color: var(--ui-pmc-icon);
  transition: transform 200ms var(--ui-pmc-ease), color 140ms ease;
}
.ui-pmc__next svg * { vector-effect: non-scaling-stroke; }
.ui-pmc__next:hover svg { transform: translateX(2px); color: var(--ui-pmc-ink); }

/* Touch screens: taller rows */
@media (hover: none) and (pointer: coarse) {
  .ui-pmc__item { height: 40px; }
  .ui-pmc__next { height: 36px; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-pmc__item, .ui-pmc__icon, .ui-pmc__fill, .ui-pmc__next, .ui-pmc__next svg { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-pmc {
  --ui-pmc-card: var(--sb-overlay, #1c1c1e);
  --ui-pmc-strong: var(--sb-ink, #ffffff);
  --ui-pmc-ink: var(--sb-ink, rgba(255, 255, 255, 0.9));
  --ui-pmc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-pmc-muted: var(--sb-muted, rgba(255, 255, 255, 0.46));
  --ui-pmc-faint: var(--sb-placeholder, rgba(255, 255, 255, 0.3));
  --ui-pmc-icon: var(--sb-muted, rgba(255, 255, 255, 0.46));
  --ui-pmc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-pmc-wash: var(--sb-subtle, rgba(255, 255, 255, 0.04));
  --ui-pmc-hover: var(--sb-subtle, rgba(255, 255, 255, 0.08));
  --ui-pmc-track: rgba(255, 255, 255, 0.1);
  --ui-pmc-accent: var(--sb-blue, #4fb0fe);
  --ui-pmc-focus: var(--sb-focus, rgba(77, 141, 255, 0.8));
  --ui-pmc-badge: var(--sb-danger, #ff8a7a);
  --ui-pmc-badge-wash: color-mix(in srgb, var(--sb-red, #ff6b5f) 14%, transparent);
  --ui-pmc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px rgba(0, 0, 0, 0.4));
}
:where(.dark, [data-theme="dark"]) .ui-pmc__item:active { background: rgba(255, 255, 255, 0.1); }
</style>
