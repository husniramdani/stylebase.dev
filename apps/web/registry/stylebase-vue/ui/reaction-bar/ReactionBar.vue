<script lang="ts">
import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from "vue"

export type ReactionKey = "like" | "comment" | "repost" | "share"

export type ReactionState = { count: number; active?: boolean }

/** 1234 → "1.2K", like social apps – rounded so 999,950 reads "1M", not "1000K" */
const compact = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
})
const short = (n: number) =>
  n >= 10_000 && n < 1_000_000
    ? compact.format(Math.round(n / 1000) * 1000)
    : compact.format(n)

/** The count glides to its new width; each changed digit rolls in from below */
const Count = defineComponent({
  props: { value: { type: Number, required: true } },
  setup(props) {
    const outer = ref<HTMLSpanElement | null>(null)
    const inner = ref<HTMLSpanElement | null>(null)
    const text = () => (props.value > 0 ? short(props.value) : "")

    const fit = () => {
      if (outer.value && inner.value)
        outer.value.style.width = `${inner.value.offsetWidth}px`
    }
    onMounted(() => {
      fit()
      requestAnimationFrame(() => outer.value?.setAttribute("data-smooth", ""))
      // A font that loads after the count was drawn (Inter, late) changes its width
      document.fonts?.addEventListener("loadingdone", fit)
    })
    onBeforeUnmount(() => document.fonts?.removeEventListener("loadingdone", fit))
    watch(text, fit, { flush: "post" })

    return () => {
      const t = text()
      return h("span", { class: "ui-rbc__count", ref: outer, "aria-hidden": "true" }, [
        h(
          "span",
          { class: "ui-rbc__digits", ref: inner },
          t.split("").map((d, i) =>
            h("span", { key: `${t.length - i}-${d}`, class: "ui-rbc__digit" }, d)
          )
        ),
      ])
    }
  },
})
</script>

<script setup lang="ts">
/*
 * Reaction Bar (clean style) – like, comment, repost and share as a row of quiet chips, in a single self-contained component.
 * Tapping an action marks the chip as yours with a light blue tint, its icon pops, and the count rolls in digit by
 * digit while the chip glides to its new width. The styles are in the <style> block below, so no extra files are needed.
 */
import { computed, reactive } from "vue"

const props = withDefaults(
  defineProps<{
    /** Starting counts and whether each action is already taken */
    reactions?: Partial<Record<ReactionKey, ReactionState>>
    /** Hide actions you don't need */
    actions?: ReactionKey[]
  }>(),
  {
    reactions: () => ({}),
    actions: () => ["like", "comment", "repost", "share"],
  }
)

const emit = defineEmits<{
  /** After an action was toggled, with its new state */
  react: [key: ReactionKey, state: Required<ReactionState>]
}>()

const labels: Record<ReactionKey, [string, string]> = {
  like: ["Like", "likes"],
  comment: ["Comment", "comments"],
  repost: ["Repost", "reposts"],
  share: ["Share", "shares"],
}

const exact = new Intl.NumberFormat("en")
/** Counts are whole, never negative – NaN, Infinity and the like count as 0 */
const clean = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0

// Only known actions, each once
const actions = computed(() =>
  (Array.isArray(props.actions) ? props.actions : []).filter(
    (k, i, all) => k in labels && all.indexOf(k) === i
  )
)

// The starting reactions are read once – after that the bar keeps its own state
const state = reactive(
  Object.fromEntries(
    (Object.keys(labels) as ReactionKey[]).map((k) => [
      k,
      {
        count: clean(props.reactions?.[k]?.count),
        active: props.reactions?.[k]?.active === true,
      },
    ])
  ) as Record<ReactionKey, Required<ReactionState>>
)
const popped = reactive<Record<string, number>>({})

function toggle(key: ReactionKey) {
  const cur = state[key]
  const next = {
    active: !cur.active,
    count: Math.max(0, cur.count + (cur.active ? -1 : 1)),
  }
  state[key] = next
  // A new key restarts the pop animation on every tap
  popped[key] = (popped[key] ?? 0) + 1
  emit("react", key, { ...next })
}

const ariaLabel = (key: ReactionKey) => {
  const { count } = state[key]
  const [verb, noun] = labels[key]
  return `${verb}${count ? `, ${exact.format(count)} ${count === 1 ? noun.slice(0, -1) : noun}` : ""}`
}
</script>

<template>
  <div v-if="actions.length" class="ui-rbc" role="group" aria-label="Reactions">
    <button
      v-for="key in actions"
      :key="key"
      type="button"
      class="ui-rbc__btn"
      :data-kind="key"
      :aria-pressed="state[key].active"
      :aria-label="ariaLabel(key)"
      :title="
        state[key].count >= 1000
          ? `${exact.format(state[key].count)} ${labels[key][1]}`
          : undefined
      "
      @click="toggle(key)"
    >
      <span
        :key="popped[key] ?? 0"
        class="ui-rbc__icon"
        :data-pop="popped[key] ? true : undefined"
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.65"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path
            v-if="key === 'like'"
            class="ui-rbc__fill"
            d="M19.46 4c-2.68-1.65-5.02-.99-6.43.07-.57.43-.86.65-1.03.65s-.46-.22-1.03-.65C9.56 3.01 7.22 2.35 4.54 4 1.02 6.15.22 13.27 8.34 19.28 9.89 20.43 10.66 21 12 21s2.11-.57 3.66-1.72C23.78 13.27 22.98 6.15 19.46 4Z"
          />
          <path
            v-else-if="key === 'comment'"
            class="ui-rbc__fill"
            d="M12 21.5c5.52 0 10-4.25 10-9.5S17.52 2.5 12 2.5 2 6.75 2 12c0 1.36.3 2.65.84 3.82.15.31.2.66.1 1l-.6 2.23a1.08 1.08 0 0 0 1.6 1.59l2.22-.6c.34-.09.69-.04 1 .1 1.17.55 2.46.86 4.84.86Z"
          />
          <template v-else-if="key === 'repost'">
            <path d="M16.5 3.5 19 6l-2.5 2.5" />
            <path d="M19 6H8a4 4 0 0 0-4 4v1" />
            <path d="M7.5 20.5 5 18l2.5-2.5" />
            <path d="M5 18h11a4 4 0 0 0 4-4v-1" />
          </template>
          <template v-else>
            <path d="M21 3 10.5 13.5" />
            <path d="M21 3 14.6 20.6a.5.5 0 0 1-.93.05L10.5 13.5 3.35 10.33a.5.5 0 0 1 .05-.93Z" />
          </template>
        </svg>
      </span>
      <Count :value="state[key].count" />
    </button>
  </div>
</template>

<style>
.ui-rbc {
  --ui-rbc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-rbc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-rbc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-rbc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-rbc-wash: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-rbc-accent: rgba(0, 96, 226, 0.765);
  --ui-rbc-mine: rgba(0, 96, 226, 0.05);
  --ui-rbc-mine-line: rgba(0, 96, 226, 0.35);
  --ui-rbc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-rbc-ease: cubic-bezier(0.85, 0, 0.15, 1);
  --ui-rbc-h: 28px;
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  max-width: 100%;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ui-rbc-text);
  -webkit-font-smoothing: antialiased;
}
.ui-rbc *, .ui-rbc *::before, .ui-rbc *::after { box-sizing: border-box; }
:where(.ui-rbc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
:where(.ui-rbc) svg { display: block; flex: none; }

/* A chip: the tab-chip look – inset hairline, radius 6. Without a count it is a square-ish icon chip */
.ui-rbc__btn {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  height: var(--ui-rbc-h);
  padding: 0 8px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  box-shadow: inset 0 0 0 0.5px var(--ui-rbc-line);
  color: var(--ui-rbc-text);
  transition: background-color 90ms ease, box-shadow 160ms ease, color 160ms ease;
  -webkit-tap-highlight-color: transparent;
}
.ui-rbc__btn:focus-visible { outline: 2px solid var(--ui-rbc-focus); outline-offset: 2px; }
@media (hover: hover) {
  .ui-rbc__btn:hover { background-color: var(--ui-rbc-wash); color: var(--ui-rbc-ink); }
  .ui-rbc__btn:hover .ui-rbc__icon { color: var(--ui-rbc-ink); }
}
/* Your own reaction: a minimal blue tint with a light blue hairline */
.ui-rbc__btn[aria-pressed="true"],
.ui-rbc__btn[aria-pressed="true"]:hover {
  background-color: var(--ui-rbc-mine);
  box-shadow: inset 0 0 0 0.5px var(--ui-rbc-mine-line);
  color: var(--ui-rbc-accent);
}

.ui-rbc__icon { display: grid; place-items: center; flex: none; width: 16px; height: 16px; color: var(--ui-rbc-icon); transition: color 160ms ease; }
.ui-rbc__fill { fill: transparent; transition: fill 160ms ease; }
.ui-rbc__btn[aria-pressed="true"] .ui-rbc__icon { color: var(--ui-rbc-accent); }
.ui-rbc__btn[aria-pressed="true"] .ui-rbc__fill { fill: currentColor; }
/* Press pop: shrinks, springs past full size, settles */
.ui-rbc__icon[data-pop] { animation: ui-rbc-pop 320ms cubic-bezier(0.65, 0, 0.35, 1); }

/* Count: the width glides, digits roll */
.ui-rbc__count {
  display: inline-block;
  overflow: hidden;
  width: 0;
  height: 20px;
}
.ui-rbc__count[data-smooth] { transition: width 400ms var(--ui-rbc-ease); }
/* Numbers read left to right in every language; the 6px gap stays on the icon's side */
.ui-rbc__digits {
  display: inline-flex;
  direction: ltr;
  padding: 0 2px 0 6px;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ui-rbc__count:dir(rtl) .ui-rbc__digits:not(:empty) { padding: 0 6px 0 2px; }
.ui-rbc__digits:empty { padding: 0; }
.ui-rbc__digit { display: inline-block; animation: ui-rbc-roll 400ms var(--ui-rbc-ease) both; }

@keyframes ui-rbc-pop {
  0% { transform: scale(1); }
  35% { transform: scale(0.75); }
  70% { transform: scale(1.12); }
  100% { transform: scale(1); }
}
@keyframes ui-rbc-roll {
  from { opacity: 0; transform: translateY(70%); }
}

/* Touch screens: taller chips */
@media (hover: none) and (pointer: coarse) {
  /* 36px chips 12px apart: a 48px target around each, even without a count */
  .ui-rbc { --ui-rbc-h: 36px; gap: 12px; }
  .ui-rbc__btn { padding: 0 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-rbc__icon[data-pop], .ui-rbc__digit { animation: none; }
  .ui-rbc__count[data-smooth] { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-rbc {
  --ui-rbc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-rbc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-rbc-icon: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-rbc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-rbc-wash: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-rbc-accent: var(--sb-blue, #50b2fd);
  --ui-rbc-mine: rgba(77, 141, 255, 0.14);
  --ui-rbc-mine-line: rgba(77, 141, 255, 0.4);
  --ui-rbc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
</style>
