<script lang="ts">
export type NoticePattern = "orbit" | "grid" | "rays"

export type Notice = {
  id: string
  /** Small label in the pill, e.g. "Notice" */
  badge?: string
  title: string
  text: string
  action?: {
    label: string
    href?: string
    onClick?: () => void
    external?: boolean
  }
  /** Line art in the top-right corner */
  pattern?: NoticePattern
}

const PEEK = 12 // how far each card behind peeks out below the one in front, in px
</script>

<script setup lang="ts">
/*
 * Notification Stack (clean style) – notices stacked behind each other, a single self-contained component.
 * One white card per notice with hairline shadows instead of borders, Inter at 13/15px, quiet line art.
 * Only the front card can be read; the others peek out below it. Dismissing the front card slides it away and
 * the next one moves up – one notice at a time.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useId,
  watch,
} from "vue"

const props = defineProps<{
  notices: Notice[]
}>()

const emit = defineEmits<{
  /** After a notice was dismissed */
  dismiss: [notice: Notice]
}>()

const items = shallowRef(props.notices)
const leaving = shallowRef(new Set<string>())
// New notices from the parent join the stack; dismissed ones stay gone
const removed = new Set<string>()
watch(
  () => props.notices,
  (notices) => (items.value = notices.filter((n) => !removed.has(n.id)))
)
// Title ids carry the stack's own id, so two stacks with the same notices on one page don't share them
const uid = useId()
const heights = ref<Record<string, number>>({})
const refs = new Map<string, HTMLElement>()
const timers = new Set<number>()

const visible = computed(() =>
  items.value.filter((n) => !leaving.value.has(n.id))
)
const behind = computed(() => Math.min(visible.value.length - 1, 2))

// The front card's height sets the height of the stack – measured after mount and after the list changes
let ro: ResizeObserver | undefined
function observe() {
  const measure = () => {
    const next: Record<string, number> = {}
    // The full height of the text, also for a card behind that is cut to the front card's height. Not scrollHeight:
      // that counts the 160px corner art, which would make every card at least 160 tall
    refs.forEach(
      (el, id) =>
        (next[id] = (el.querySelector<HTMLElement>(".ui-nsc__body")?.offsetHeight ?? 0) + el.offsetHeight - el.clientHeight)
    )
    heights.value = next
  }
  measure()
  ro?.disconnect()
  ro = new ResizeObserver(measure)
  refs.forEach((el) => ro!.observe(el))
}
onMounted(observe)
// A dismiss that starts renders the next card in line (the fifth), which is measured right away
watch([items, leaving], observe, { flush: "post" })

function setRef(id: string, el: unknown) {
  if (el) refs.set(id, el as HTMLElement)
  else refs.delete(id)
}

function dismiss(notice: Notice) {
  leaving.value = new Set(leaving.value).add(notice.id)
  emit("dismiss", notice)
  const timer = window.setTimeout(() => {
    timers.delete(timer)
    removed.add(notice.id)
    items.value = items.value.filter((n) => n.id !== notice.id)
    const next = new Set(leaving.value)
    next.delete(notice.id)
    leaving.value = next
  }, 320)
  timers.add(timer)
}
onBeforeUnmount(() => {
  ro?.disconnect()
  timers.forEach((t) => window.clearTimeout(t))
})

const front = computed(() =>
  visible.value[0] ? (heights.value[visible.value[0].id] ?? 0) : 0
)

/** Where a card sits: its depth in the stack, and its inline style */
function place(notice: Notice) {
  const i = visible.value.findIndex((n) => n.id === notice.id)
  const gone = i === -1
  const depth = Math.max(0, i)
  const isBehind = !gone && depth > 0
  // Cards behind are lined up on the front card's bottom edge, a little lower and smaller each
  // A card behind that is taller than the front one is cut to its height, so it never peeks out above
  const y =
    gone || depth === 0
      ? 0
      : front.value -
        Math.min(heights.value[notice.id] ?? front.value, front.value) +
        Math.min(depth, 2) * PEEK
  const scale = gone ? 1 : 1 - Math.min(depth, 2) * 0.05
  return {
    notice,
    gone,
    depth,
    isBehind,
    style: {
      zIndex: gone ? 10 : 10 - depth,
      transform: gone ? undefined : `translateY(${y}px) scale(${scale})`,
      opacity: depth > 2 ? 0 : undefined,
      maxHeight: isBehind && front.value ? `${front.value}px` : undefined,
    },
  }
}

// Only the cards that can show are rendered – a long list stays light
const cards = computed(() =>
  items.value.map(place).filter((card) => card.gone || card.depth <= 3)
)

/** A button that goes away or turns off with the focus on it hands the focus to `to` (given its old parent), not the page */
function keepFocus(e: { target: EventTarget | null; relatedTarget: EventTarget | null }, to: (parent: HTMLElement | null) => HTMLElement | null | undefined) {
  const from = e.target as HTMLButtonElement
  const parent = from.parentElement
  if (e.relatedTarget) return
  queueMicrotask(() => {
    const at = document.activeElement
    if ((at && at !== document.body) || (from.isConnected && !from.disabled && !from.closest("[inert]"))) return
    to(parent)?.focus({ preventScroll: true })
  })
}

const nextClose = (top: HTMLElement | null) =>
  top
    ?.closest(".ui-nsc")
    ?.querySelector<HTMLElement>('.ui-nsc__card[data-depth="0"] .ui-nsc__close')

const rays = [0, 1, 2, 3, 4, 5, 6, 7].map(
  (i) =>
    `M210 6 L${210 - Math.cos((i * Math.PI) / 16) * 230} ${6 + Math.sin((i * Math.PI) / 16) * 230}`
)
</script>

<template>
  <!-- Dismissing the front card hands the focus to the close button of the card that moves up -->
  <section
    class="ui-nsc"
    aria-label="Notifications"
    :style="{ height: `${visible.length ? front + behind * PEEK : 0}px` }"
    @focusout="keepFocus($event, nextClose)"
  >
    <article
      v-for="{ notice, gone, depth, isBehind, style } in cards"
      :key="notice.id"
      :ref="(el) => setRef(notice.id, el)"
      class="ui-nsc__card"
      :data-depth="gone ? undefined : depth"
      :data-leaving="gone || undefined"
      :aria-labelledby="`${uid}-${notice.id}-title`"
      :aria-hidden="isBehind || undefined"
      :inert="isBehind || gone"
      :style="style"
    >
      <!-- Quiet line art for the top-right corner – fades out towards the text -->
      <svg
        class="ui-nsc__pattern"
        viewBox="0 0 220 160"
        fill="none"
        aria-hidden="true"
      >
        <template v-if="(notice.pattern ?? 'orbit') === 'orbit'">
          <circle cx="190" cy="10" r="46" />
          <circle cx="190" cy="10" r="86" />
          <circle cx="190" cy="10" r="128" />
          <path d="M60 160 220 0M0 58h220M150 0v160" />
          <circle cx="150" cy="58" r="3.5" class="ui-nsc__dot" />
        </template>
        <template v-if="notice.pattern === 'grid'">
          <path
            v-for="x in [30, 60, 90, 120, 150, 180, 210]"
            :key="`x${x}`"
            :d="`M${x} 0v160`"
          />
          <path
            v-for="y in [20, 50, 80, 110, 140]"
            :key="`y${y}`"
            :d="`M0 ${y}h220`"
          />
          <rect
            x="150"
            y="50"
            width="30"
            height="30"
            class="ui-nsc__fill"
          />
          <circle cx="180" cy="50" r="3.5" class="ui-nsc__dot" />
        </template>
        <template v-if="notice.pattern === 'rays'">
          <path v-for="(d, i) in rays" :key="i" :d="d" />
          <path d="M120 6a90 90 0 0 0 90 90" />
          <circle cx="146" cy="70" r="3.5" class="ui-nsc__dot" />
        </template>
      </svg>
      <div class="ui-nsc__body">
        <div class="ui-nsc__top">
          <span
            v-if="notice.badge"
            class="ui-nsc__badge"
            dir="auto"
            :title="notice.badge"
            >{{ notice.badge }}</span
          >
          <span v-else />
          <button
            type="button"
            class="ui-nsc__close"
            :aria-label="`Dismiss ${notice.title}`"
            @click.stop="dismiss(notice)"
          >
            <svg
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.1"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        </div>
        <h3 :id="`${uid}-${notice.id}-title`" class="ui-nsc__title" dir="auto">
          {{ notice.title }}
        </h3>
        <p class="ui-nsc__text" dir="auto">{{ notice.text }}</p>
        <template v-if="notice.action">
          <a
            v-if="notice.action.href"
            class="ui-nsc__btn"
            dir="auto"
            :href="notice.action.href"
            :target="notice.action.external ? '_blank' : undefined"
            :rel="notice.action.external ? 'noreferrer' : undefined"
            @click="notice.action.onClick?.()"
          >
            {{ notice.action.label
            }}<svg
              v-if="notice.action.external"
              viewBox="0 0 16 16"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.1"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M5 11 11 5M6 5h5v5" />
            </svg>
          </a>
          <button
            v-else
            type="button"
            class="ui-nsc__btn"
            dir="auto"
            @click="notice.action.onClick?.()"
          >
            {{ notice.action.label }}
          </button>
        </template>
      </div>
    </article>
  </section>
</template>

<style>
/* Colors and motion as variables – override them on .ui-nsc */
.ui-nsc {
  --ui-nsc-card: var(--sb-surface, #fefefe);
  --ui-nsc-strong: var(--sb-main, #000000);
  --ui-nsc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-nsc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-nsc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-nsc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-nsc-wash: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-nsc-fill: var(--sb-subtle, rgba(0, 0, 0, 0.06));
  --ui-nsc-art: rgba(0, 0, 0, 0.07);
  --ui-nsc-accent: rgba(0, 96, 226, 0.765);
  --ui-nsc-accent-bg: rgba(0, 96, 226, 0.05);
  --ui-nsc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  --ui-nsc-shadow: 0 0 0 0.5px var(--sb-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-nsc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 3px 0 rgba(0, 0, 0, 0.07);
  --ui-nsc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  position: relative;
  box-sizing: border-box;
  container-type: inline-size;
  width: 100%;
  max-width: 380px;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
  color: var(--ui-nsc-ink);
  text-align: left;
  -webkit-font-smoothing: antialiased;
  transition: height 460ms var(--ui-nsc-ease);
}
.ui-nsc *, .ui-nsc *::before, .ui-nsc *::after { box-sizing: border-box; }
:where(.ui-nsc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where(.ui-nsc) svg { flex: none; }
.ui-nsc button:focus-visible,
.ui-nsc a:focus-visible { outline: 2px solid var(--ui-nsc-focus); outline-offset: 2px; }

/* One white card per notice – the edge is a shadow, not a border */
.ui-nsc__card {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  overflow: hidden;
  border-radius: var(--sb-radius-lg, 10px);
  background: var(--ui-nsc-card);
  box-shadow: var(--sb-shadow-card, var(--ui-nsc-shadow));
  transform-origin: 50% 100%;
  transition:
    transform 460ms var(--ui-nsc-ease),
    opacity 300ms ease,
    box-shadow 300ms ease;
}
/* Cards behind show only their edge */
.ui-nsc__card > * { transition: opacity 260ms ease; }
.ui-nsc__card:not([data-depth="0"]) > * { opacity: 0; }
.ui-nsc__card[data-leaving] {
  opacity: 0;
  transform: translateX(40px) scale(0.98) !important;
  transition: transform 320ms var(--ui-nsc-ease), opacity 240ms ease;
}

/* Quiet hairline art in the top-right corner, with one blue mark */
.ui-nsc__pattern {
  position: absolute;
  top: 0;
  right: 0;
  width: 220px;
  height: 160px;
  stroke: var(--ui-nsc-art);
  stroke-width: 0.75;
  pointer-events: none;
  -webkit-mask-image: radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%);
  mask-image: radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%);
}
.ui-nsc__dot { fill: var(--ui-nsc-accent); stroke: none; }
.ui-nsc__fill { fill: var(--ui-nsc-accent-bg); }

.ui-nsc__body {
  position: relative;
  padding: 12px 12px 16px 16px;
}
.ui-nsc__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
  margin-bottom: 8px;
}
/* Tiny label: tinted fill, 10px uppercase */
.ui-nsc__badge {
  padding: 2px 6px;
  border-radius: var(--sb-radius-sm, 5px);
  background: var(--ui-nsc-fill);
  font-size: 10px;
  font-weight: 500;
  line-height: 16px;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: var(--ui-nsc-text);
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* Ghost icon button */
.ui-nsc__close {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  transition: background-color 140ms ease, color 140ms ease;
}
:where(.ui-nsc) .ui-nsc__close { color: var(--ui-nsc-icon); }
.ui-nsc__close:hover { background: var(--ui-nsc-wash); color: var(--ui-nsc-ink); }
.ui-nsc__title {
  margin: 0;
  padding-right: 4px;
  font-size: 15px;
  font-weight: 500;
  line-height: 24px;
  color: var(--ui-nsc-strong);
  text-align: start;
  overflow-wrap: anywhere;
}
.ui-nsc__text {
  margin: 2px 0 0;
  padding-right: 4px;
  max-width: 38ch;
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-nsc-text);
  text-align: start;
  overflow-wrap: anywhere;
  white-space: pre-line;
}
/* Secondary button: white with the card's hairline shadow */
.ui-nsc__btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  /* Grows with a long label instead of leaving the card */
  min-height: 28px;
  max-width: 100%;
  margin-top: 12px;
  padding: 4px 10px;
  border-radius: calc(var(--sb-radius, 7px) - 1px);
  text-align: start;
  overflow-wrap: anywhere;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  text-decoration: none;
  transition: background-color 140ms ease, box-shadow 140ms ease, transform 160ms var(--ui-nsc-ease);
}
:where(.ui-nsc) .ui-nsc__btn { background: var(--ui-nsc-card); box-shadow: var(--ui-nsc-shadow); color: var(--ui-nsc-strong); }
.ui-nsc__btn:has(svg) { padding: 4px 8px 4px 10px; }
.ui-nsc__btn:hover { box-shadow: var(--ui-nsc-shadow-hover); }
.ui-nsc__btn:active { transform: scale(0.97); }
.ui-nsc__btn svg { color: var(--ui-nsc-icon); }

/* Narrow stacks (phones) */
@container (max-width: 340px) {
  .ui-nsc__body { padding: 10px 10px 14px 14px; }
  .ui-nsc__text { max-width: none; }
}
/* Touch screens: bigger tap targets */
@media (pointer: coarse) {
  .ui-nsc__close { width: 36px; height: 36px; margin: -4px -4px -4px 0; }
  .ui-nsc__btn { min-height: 36px; padding: 8px 14px; }
  .ui-nsc__btn:has(svg) { padding: 8px 12px 8px 14px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-nsc, .ui-nsc__card, .ui-nsc__card > * { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-nsc {
  --ui-nsc-card: var(--sb-surface, #1e1e20);
  --ui-nsc-strong: var(--sb-main, #ffffff);
  --ui-nsc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-nsc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-nsc-icon: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-nsc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-nsc-wash: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-nsc-fill: var(--sb-subtle, rgba(255, 255, 255, 0.08));
  --ui-nsc-art: rgba(255, 255, 255, 0.07);
  --ui-nsc-accent: var(--sb-blue, #50b2fd);
  --ui-nsc-accent-bg: rgba(77, 141, 255, 0.1);
  --ui-nsc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
  --ui-nsc-shadow: 0 0 0 0.5px var(--sb-border, rgba(255, 255, 255, 0.1)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-nsc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.16)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
}
:where(.dark, [data-theme="dark"]) .ui-nsc .ui-nsc__btn { background: rgba(255, 255, 255, 0.04); }
</style>
