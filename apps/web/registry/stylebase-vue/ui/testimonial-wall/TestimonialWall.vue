<script lang="ts">
export type Testimonial = {
  /** The quote itself – mix short and long ones, the masonry looks more natural */
  quote: string
  name: string
  /** e.g. "Design Engineer" */
  role?: string
  /** e.g. "Fieldnote" – shown after the role */
  company?: string
  /** Photo URL; without one the initials sit on a soft gray circle */
  avatar?: string
  /** 1–5 – a small, calm gray star row above the quote */
  rating?: number
  /** A small gray check beside the name */
  verified?: boolean
}
</script>

<script setup lang="ts">
/*
 * Testimonial Wall (clean) – the landing-page wall of quotes, in one component and its card.
 * A calm white section: single white quote cards drawn with a hairline shadow instead of a border, 14/22 quotes,
 * small 32px avatars, a quiet gray star row and generous, even gaps instead of any lines; the top and bottom edges
 * dissolve in a long, soft fade. Quotes are dealt into columns (3 on wide containers, 2 on tablets, 1 on phones –
 * measured on the wall itself, not the window) that scroll vertically and endlessly, alternating up and down at
 * slightly different speeds. Every column repeats a measured set of cards and wraps by exactly its height, so the
 * loop has no gap and no jump. One requestAnimationFrame loop owns a velocity per column: hovering or
 * keyboard-focusing a column eases it to a stop, leaving winds it back up, and dragging it with the mouse scrubs it
 * with inertia. On touch the page keeps scrolling natively – pressing and holding a column pauses it to read. It
 * only runs while on screen, and prefers-reduced-motion shows a static grid instead.
 * The styles are in the <style> block below.
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue"

import TestimonialCard from "./TestimonialCard.vue"

const props = withDefaults(
  defineProps<{
    items: Testimonial[]
    /** Most columns on a wide container – narrower containers use fewer (2 below 740px, 1 below 480px) */
    columns?: 1 | 2 | 3
    /** Pixels per second of the first column; the others run a little slower and faster */
    speed?: number
    /** Ease a column to a stop while the pointer is over it or a card in it has keyboard focus */
    pauseOnHover?: boolean
    /** Accessible name of the wall */
    label?: string
  }>(),
  { columns: 3, speed: 28, pauseOnHover: true, label: "What customers say" }
)

/** Motion state of one column, kept out of Vue's reactivity so the loop never re-renders */
type ColState = {
  /** Offset into the loop in px – the real set starts at -x */
  y: number
  v: number
  /** Height of one set, including its trailing gap – the wrap distance */
  h: number
  drag: null | {
    id: number
    lastY: number
    lastT: number
    moved: number
    captured: boolean
  }
  /** Pending nudge (px) to bring a focused card into view */
  seek: number
}

/** Run direction and pace of each column: up, down, up – never quite in step */
const PACE = [1, -0.84, 1.12]
/** Where each column starts in its loop, so the rows of cards don't line up */
const START = [0, 0.42, 0.18]

const mod = (n: number, m: number) => (m > 0 ? ((n % m) + m) % m : 0)
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))

/** Container width → column count; matches the container queries in the styles */
const fit = (width: number, max: number) =>
  Math.min(max, width >= 740 ? 3 : width >= 480 ? 2 : 1)

const root = ref<HTMLDivElement | null>(null)
const cols: (HTMLDivElement | null)[] = []
const tracks: (HTMLDivElement | null)[] = []
const sets: (HTMLUListElement | null)[] = []
const state: ColState[] = []
const hover: boolean[] = []
const hold: boolean[] = []
const focus: boolean[] = []
const fitCount = ref<number>(props.columns)
// Never more columns than quotes, so one or two quotes don't leave empty lanes
const count = computed(() =>
  Math.max(1, Math.min(fitCount.value, props.items.length))
)
const copies = ref<number[]>([])
const reduced = ref(false)

// Deal the quotes into columns: 1, 2, 3, 1, 2, 3 … so short and long ones mix in every column
const dealt = computed<Testimonial[][]>(() =>
  Array.from({ length: count.value }, (_, c) =>
    props.items.filter((_, i) => i % count.value === c)
  )
)

let mq: MediaQueryList | undefined
const syncReduced = () => (reduced.value = !!mq?.matches)

// Column count follows the wall's own width (before paint, so it never flashes the wrong layout)
let stopFit = () => {}
function startFit() {
  stopFit()
  stopFit = () => {}
  const el = root.value
  if (!el) return
  const measure = () => (fitCount.value = fit(el.clientWidth, props.columns))
  measure()
  const ro = new ResizeObserver(measure)
  ro.observe(el)
  stopFit = () => ro.disconnect()
}
watch(() => props.columns, startFit, { flush: "post" })

// Measure every column: one set's height and how many copies cover the column plus one wrap
let stopMeasure = () => {}
function startMeasure() {
  stopMeasure()
  stopMeasure = () => {}
  if (reduced.value) return
  const measure = () => {
    const next = dealt.value.map((_, i) => {
      const set = sets[i]
      const col = cols[i]
      if (!set || !col) return 2
      // Layout px, not screen px – a CSS zoom or scale on an ancestor must not skew the wrap distance
      const scale =
        col.getBoundingClientRect().height / (col.offsetHeight || 1) || 1
      const h = set.getBoundingClientRect().height / scale
      const s = (state[i] ??= {
        y: h * (START[i] ?? 0),
        v: 0,
        h,
        drag: null,
        seek: 0,
      })
      // Keep the same spot within the set when its height changes (fewer columns, font load)
      if (s.h > 0 && h > 0 && s.h !== h) s.y = (s.y / s.h) * h
      s.h = h
      // Capped, as a guard against a column that isn't given a height
      return h > 0 ? Math.min(12, Math.ceil(col.clientHeight / h) + 1) : 2
    })
    state.length = dealt.value.length
    const prev = copies.value
    if (!(prev.length === next.length && prev.every((c, i) => c === next[i])))
      copies.value = next
  }
  measure()
  const ro = new ResizeObserver(measure)
  for (const el of [
    ...sets.slice(0, count.value),
    ...cols.slice(0, count.value),
  ])
    if (el) ro.observe(el)
  stopMeasure = () => ro.disconnect()
}
watch([reduced, count, () => props.items], startMeasure, { flush: "post" })

// The loop: one velocity per column that eases toward its target, so stops and starts are never abrupt
let stopLoop = () => {}
function startLoop() {
  stopLoop()
  stopLoop = () => {}
  const el = root.value
  if (reduced.value || !el) return
  let raf = 0
  let last = 0
  let visible = false

  const frame = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
    last = now
    const { speed, pauseOnHover } = props
    const n = count.value
    for (let i = 0; i < n; i++) {
      const s = state[i]
      const track = tracks[i]
      if (!s || !track || s.h <= 0) continue
      const pace = n === 1 ? 1 : PACE[i % 3]!
      const stopped = hold[i] || focus[i] || (pauseOnHover && hover[i])
      if (!s.drag) {
        const target = stopped ? 0 : speed * pace
        // A fling coasts out; slowing down for hover is a little quicker than winding back up
        const fling = Math.abs(s.v - target) > Math.max(120, speed * 2)
        const tau = fling ? 0.55 : stopped ? 0.32 : 0.7
        s.v += (target - s.v) * (1 - Math.exp(-dt / tau))
        s.y += s.v * dt
        if (s.seek) {
          const step = s.seek * (1 - Math.exp(-dt / 0.12))
          s.y += step
          s.seek = Math.abs(s.seek - step) < 0.5 ? 0 : s.seek - step
        }
      }
      // While a card has keyboard focus the column may sit just outside one wrap (see onFocusCard);
      // otherwise the offset stays inside one set, where every copy looks the same
      s.y = focus[i] ? clamp(s.y, -s.h, s.h * 2) : mod(s.y, s.h)
      track.style.transform = `translate3d(0, ${-(s.h + s.y)}px, 0)`
    }
    raf = visible ? requestAnimationFrame(frame) : 0
  }

  // Runs only while on screen
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (visible && !raf) {
      last = 0
      raf = requestAnimationFrame(frame)
    }
  })
  io.observe(el)
  stopLoop = () => {
    io.disconnect()
    cancelAnimationFrame(raf)
  }
}
watch(reduced, startLoop, { flush: "post" })

onMounted(() => {
  mq = window.matchMedia("(prefers-reduced-motion: reduce)")
  syncReduced()
  mq.addEventListener("change", syncReduced)
  startFit()
  startMeasure()
  startLoop()
})
onBeforeUnmount(() => {
  mq?.removeEventListener("change", syncReduced)
  stopFit()
  stopMeasure()
  stopLoop()
})

/* ---------- Drag (mouse, pen) and press-and-hold (touch) ---------- */

function onPointerDown(i: number, e: PointerEvent) {
  const s = state[i]
  if (!s) return
  // Touch: the page keeps scrolling natively, a finger resting on a column just holds it still
  if (e.pointerType === "touch") {
    hold[i] = true
    return
  }
  if (e.button !== 0) return
  s.drag = {
    id: e.pointerId,
    lastY: e.clientY,
    lastT: e.timeStamp,
    moved: 0,
    captured: false,
  }
  s.v = 0
}

function onPointerMove(i: number, e: PointerEvent) {
  const s = state[i]
  const d = s?.drag
  if (!s || !d || d.id !== e.pointerId) return
  const col = e.currentTarget as HTMLElement
  const scale =
    col.getBoundingClientRect().height / (col.offsetHeight || 1) || 1
  const dy = (e.clientY - d.lastY) / scale
  const dt = Math.max(1, e.timeStamp - d.lastT) / 1000
  d.moved += Math.abs(dy)
  // Capture only once it is clearly a drag, so a plain click still focuses a card or follows a link
  if (!d.captured && d.moved > 4) {
    d.captured = true
    col.setPointerCapture(e.pointerId)
    col.setAttribute("data-dragging", "")
  }
  s.y -= dy
  // Smoothed release velocity in px/s
  s.v = s.v * 0.6 + (-dy / dt) * 0.4
  d.lastY = e.clientY
  d.lastT = e.timeStamp
}

function onPointerUp(i: number, e: PointerEvent) {
  hold[i] = false
  const s = state[i]
  const d = s?.drag
  if (!s || !d || d.id !== e.pointerId) return
  const col = e.currentTarget as HTMLElement
  // A pause before letting go means no fling
  if (e.timeStamp - d.lastT > 80) s.v = 0
  s.v = clamp(s.v, -2400, 2400)
  s.drag = null
  col.removeAttribute("data-dragging")
  if (d.captured) {
    // Swallow the click that ends a drag, so a link inside a quote doesn't open
    const stop = (ev: MouseEvent) => {
      ev.preventDefault()
      ev.stopPropagation()
    }
    col.addEventListener("click", stop, { capture: true, once: true })
    setTimeout(
      () => col.removeEventListener("click", stop, { capture: true }),
      0
    )
  }
}

/* ---------- Keyboard: a focused card stops its column and is nudged into view ---------- */

function onFocusCard(i: number, e: FocusEvent) {
  const s = state[i]
  const col = cols[i]
  const card = e.currentTarget as HTMLElement
  if (
    reduced.value ||
    !s ||
    !col ||
    s.h <= 0 ||
    !card.matches(":focus-visible")
  )
    return
  // Layout units: the card's place in its set, the column's height
  const li = card.parentElement as HTMLElement
  const top = li.offsetTop
  const h = card.offsetHeight
  const viewH = col.clientHeight
  const pad = Math.min(56, viewH * 0.12)
  // Only the real set is focusable; pick the wrap (one set up, here or one down) that is closest, so the
  // nudge is short – every copy looks the same, so the switch is invisible
  s.y = [s.y - s.h, s.y, s.y + s.h].reduce((best, y) =>
    Math.abs(top - y - viewH / 2) < Math.abs(top - best - viewH / 2) ? y : best
  )
  const at = top - s.y
  if (h > viewH - pad * 2 || at < pad) s.seek = at - pad
  else if (at + h > viewH - pad) s.seek = at + h - (viewH - pad)
  else s.seek = 0
}

function onPointerEnter(i: number, e: PointerEvent) {
  if (e.pointerType !== "touch") hover[i] = true
}
// Keyboard focus stops the column; a mouse click that focuses a card does not
function onFocusIn(i: number, e: FocusEvent) {
  focus[i] = (e.target as HTMLElement).matches(":focus-visible")
}
function onFocusOut(i: number, e: FocusEvent) {
  if (
    !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)
  )
    focus[i] = false
}

const el =
  <T,>(list: (T | null)[], i: number) =>
  (n: Element | ComponentPublicInstance | null) => {
    list[i] = n as T | null
  }

/** The track's offset when it renders – the loop moves it from there */
const offset = (i: number) =>
  `translate3d(0, ${-((state[i]?.h ?? 0) + (state[i]?.y ?? 0))}px, 0)`
</script>

<template>
  <div
    ref="root"
    class="ui-twc"
    role="region"
    :aria-label="label"
    :data-cols="count"
    :data-static="reduced || undefined"
    :style="{ '--ui-twc-cols': count }"
    :data-empty="items.length === 0 || undefined"
  >
    <p v-if="items.length === 0" class="ui-twc__empty">No quotes yet</p>
    <template v-else>
      <template v-for="(list, i) in dealt" :key="i">
        <!-- Reduced motion: a calm, static masonry – every quote once, nothing moves -->
        <div v-if="reduced" class="ui-twc__col">
          <ul class="ui-twc__set">
            <TestimonialCard
              v-for="(t, n) in list"
              :key="String(n)"
              :t="t"
              interactive
              @focus-card="onFocusCard(i, $event)"
            />
          </ul>
        </div>
        <div
          v-else
          :ref="el(cols, i)"
          class="ui-twc__col"
          @pointerenter="onPointerEnter(i, $event)"
          @pointerleave="hover[i] = false"
          @pointerdown="onPointerDown(i, $event)"
          @pointermove="onPointerMove(i, $event)"
          @pointerup="onPointerUp(i, $event)"
          @pointercancel="onPointerUp(i, $event)"
          @focusin="onFocusIn(i, $event)"
          @focusout="onFocusOut(i, $event)"
        >
          <div
            :ref="el(tracks, i)"
            class="ui-twc__track"
            :style="{ transform: offset(i) }"
          >
            <!-- One copy above the real set and enough below it, so a nudge or a wrap never shows a gap -->
            <!-- Only the real set is read out and reachable by Tab; the copies are decoration -->
            <ul
              v-for="c in 1 + Math.max(2, copies[i] ?? 2)"
              :key="c === 2 ? 'real' : c - 1"
              :ref="c === 2 ? el(sets, i) : undefined"
              class="ui-twc__set"
              :aria-hidden="c !== 2 || undefined"
              :inert="c !== 2 || undefined"
            >
              <TestimonialCard
                v-for="(t, n) in list"
                :key="`${c - 1}-${n}`"
                :t="t"
                :interactive="c === 2"
                @focus-card="onFocusCard(i, $event)"
              />
            </ul>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>

<style>
.ui-twc {
  --ui-twc-card: var(--sb-surface, #fefefe);
  --ui-twc-title: var(--sb-main, #000000);
  --ui-twc-text: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-twc-muted: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-twc-faint: var(--sb-placeholder, rgba(0, 0, 0, 0.27));
  --ui-twc-star: rgba(0, 0, 0, 0.36);
  --ui-twc-star-off: rgba(0, 0, 0, 0.08);
  --ui-twc-initials: #f5f5f5;
  --ui-twc-initials-ink: rgba(0, 0, 0, 0.45);
  --ui-twc-ring: rgba(0, 0, 0, 0.06);
  --ui-twc-shadow: var(--sb-shadow-card, 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05));
  --ui-twc-lift: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 2px 4px 0 rgba(0, 0, 0, 0.04), 0 12px 24px -12px rgba(0, 0, 0, 0.12);
  --ui-twc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-twc-gap: 16px;
  --ui-twc-fade: 120px;
  --ui-twc-dim: 0.6;
  --ui-twc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(var(--ui-twc-cols, 3), minmax(0, 1fr));
  /* One row exactly as tall as the wall, so a column's height never follows its (repeated) content */
  grid-template-rows: minmax(0, 1fr);
  gap: var(--ui-twc-gap);
  width: 100%;
  min-width: 0;
  height: var(--ui-twc-height, 600px);
  /* Room at the sides for the lifted card's shadow and the focus ring; the wall clips everything else */
  padding-inline: 12px;
  box-sizing: border-box;
  overflow: hidden;
  /* A long, eased fade – the cards dissolve into the white instead of hitting an edge */
  -webkit-mask-image: linear-gradient(180deg, transparent 0, rgba(0, 0, 0, 0.35) calc(var(--ui-twc-fade) * 0.4), #000 var(--ui-twc-fade), #000 calc(100% - var(--ui-twc-fade)), rgba(0, 0, 0, 0.35) calc(100% - var(--ui-twc-fade) * 0.4), transparent 100%);
  mask-image: linear-gradient(180deg, transparent 0, rgba(0, 0, 0, 0.35) calc(var(--ui-twc-fade) * 0.4), #000 var(--ui-twc-fade), #000 calc(100% - var(--ui-twc-fade)), rgba(0, 0, 0, 0.35) calc(100% - var(--ui-twc-fade) * 0.4), transparent 100%);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
  -webkit-font-smoothing: antialiased;
}
:where(.ui-twc) *, :where(.ui-twc) *::before, :where(.ui-twc) *::after { box-sizing: border-box; }

.ui-twc[data-empty] { display: grid; place-items: center; height: auto; min-height: 160px; -webkit-mask-image: none; mask-image: none; }
.ui-twc .ui-twc__empty { margin: 0; font-size: 13px; line-height: 20px; color: var(--ui-twc-muted); }

.ui-twc__col {
  position: relative;
  min-width: 0;
  min-height: 0;
  height: 100%;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.ui-twc__col[data-dragging] { cursor: grabbing; }
.ui-twc__track { will-change: transform; }
.ui-twc .ui-twc__set {
  position: relative;
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}
/* Every card carries its gap below, so one set's height is exactly the wrap distance */
.ui-twc .ui-twc__item { margin: 0 0 var(--ui-twc-gap); }

.ui-twc .ui-twc__card {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
  padding: 20px;
  border-radius: calc(var(--sb-radius-lg, 10px) + 2px);
  background: var(--ui-twc-card);
  box-shadow: var(--ui-twc-shadow);
  color: var(--ui-twc-text);
  transition: transform 320ms var(--ui-twc-ease), box-shadow 320ms var(--ui-twc-ease), opacity 320ms var(--ui-twc-ease);
}
.ui-twc__card:focus { outline: none; }
.ui-twc__card:focus-visible { outline: 2px solid var(--ui-twc-focus); outline-offset: 2px; }

/* Stars sit a little closer to the quote they rate */
.ui-twc .ui-twc__stars { display: flex; gap: 2px; margin-bottom: -6px; }
.ui-twc__stars svg { display: block; width: 12px; height: 12px; fill: var(--ui-twc-star-off); }
.ui-twc__stars svg[data-on] { fill: var(--ui-twc-star); }

.ui-twc .ui-twc__quote { margin: 0; }
.ui-twc .ui-twc__quote p {
  margin: 0;
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
  letter-spacing: -0.084px;
  color: var(--ui-twc-text);
  text-wrap: pretty;
  overflow-wrap: break-word;
  /* Line breaks in a quote are kept; very long quotes stop at ten lines so a card never outgrows the wall */
  white-space: pre-line;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 10;
  line-clamp: 10;
  overflow: hidden;
}

.ui-twc .ui-twc__who { display: flex; align-items: center; gap: 10px; min-width: 0; margin: 0; }
.ui-twc__avatar {
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--ui-twc-initials);
  /* A 0.5px ring keeps light photos from melting into the card */
  box-shadow: 0 0 0 0.5px var(--ui-twc-ring);
  pointer-events: none;
}
.ui-twc__avatar--initials {
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  color: var(--ui-twc-initials-ink);
}
.ui-twc__id { display: grid; gap: 0; min-width: 0; }
.ui-twc__name {
  display: flex;
  /* Top-aligned, so the check stays on the first line when a long name wraps */
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ui-twc-title);
}
/* The name identifies the person: it wraps to a second line (an email-like name breaks anywhere) and only then is cut */
.ui-twc__name-text {
  display: -webkit-box;
  min-width: 0;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}
.ui-twc__verified { flex: none; margin-top: 3px; display: block; width: 14px; height: 14px; fill: var(--ui-twc-faint); }
/* Role and company wrap once at most, then end in an ellipsis */
.ui-twc__meta {
  min-width: 0;
  overflow: hidden;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  font-size: 12px;
  line-height: 16px;
  color: var(--ui-twc-muted);
}

/* Hover: the card under the pointer lifts a little, the rest of the wall steps back */
@media (hover: hover) {
  .ui-twc__col:not([data-dragging]) .ui-twc__card:hover { transform: translateY(-2px); box-shadow: var(--ui-twc-lift); }
  .ui-twc:has(.ui-twc__col:not([data-dragging]) .ui-twc__card:hover) .ui-twc__card:not(:hover) { opacity: var(--ui-twc-dim); }
}
/* Keyboard focus gets the same lift */
.ui-twc .ui-twc__card:focus-visible { transform: translateY(-2px); box-shadow: var(--ui-twc-lift); }

/* Touch screens: a little more room inside the cards, so a resting finger never covers the text it holds */
@media (pointer: coarse) {
  .ui-twc .ui-twc__card { padding: 20px 20px 22px; }
}

/* Narrow walls (one column on phones): a little less padding, so the quote keeps its width */
@container (max-width: 479px) {
  .ui-twc .ui-twc__card { padding: 18px; }
}
@container (max-width: 739px) {
  .ui-twc__col { --ui-twc-gap: 12px; }
}

/* Reduced motion: a static masonry that shows every quote – no fixed height, no fade */
.ui-twc[data-static] {
  height: auto;
  grid-template-rows: auto;
  overflow: visible;
  -webkit-mask-image: none;
  mask-image: none;
}
.ui-twc[data-static] .ui-twc__col { height: auto; cursor: auto; user-select: auto; -webkit-user-select: auto; }

@media (prefers-reduced-motion: reduce) {
  .ui-twc .ui-twc__card { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-twc {
  --ui-twc-card: var(--sb-surface, #1e1e20);
  --ui-twc-title: var(--sb-main, #ffffff);
  --ui-twc-text: var(--sb-main, rgba(255, 255, 255, 0.88));
  --ui-twc-muted: var(--sb-muted, rgba(255, 255, 255, 0.45));
  --ui-twc-faint: var(--sb-placeholder, rgba(255, 255, 255, 0.27));
  --ui-twc-star: rgba(255, 255, 255, 0.4);
  --ui-twc-star-off: rgba(255, 255, 255, 0.1);
  --ui-twc-initials: #2a2a2d;
  --ui-twc-initials-ink: rgba(255, 255, 255, 0.45);
  --ui-twc-ring: rgba(255, 255, 255, 0.08);
  --ui-twc-shadow: var(--sb-shadow-card, 0 0 0 0.5px rgba(255, 255, 255, 0.08), 0 1px 2px 0 rgba(0, 0, 0, 0.4));
  --ui-twc-lift: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.4), 0 12px 24px -12px rgba(0, 0, 0, 0.6);
  --ui-twc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
</style>
