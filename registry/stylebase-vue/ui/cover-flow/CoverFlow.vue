<script lang="ts">
export type CoverFlowItem = {
  id: string | number
  title?: string
  subtitle?: string
  /** Image URL – or draw your own cover in the #cover slot */
  image?: string
  alt?: string
}
</script>

<script setup lang="ts" generic="T extends CoverFlowItem">
/*
 * Cover Flow – browse covers in 3D.
 * The cover in front faces you; the others turn away and stack up on both sides, with a soft reflection
 * on the floor. Drag, flick, scrub with the trackpad, use the arrow keys or click a cover – a spring
 * carries the row along and settles on the nearest cover. The caption below rolls to the new title.
 * Everything moves on the GPU (transforms only) and Vue re-renders only when the front cover changes.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  watch,
  type VNode,
} from "vue"

const props = withDefaults(
  defineProps<{
    items: T[]
    /** Controlled front cover – use v-model:index */
    index?: number
    /** Starting cover when uncontrolled – defaults to the middle one */
    defaultIndex?: number
    /** Clicking (or pressing Enter on) the cover in front – listen with @select */
    onSelect?: (item: T, index: number) => void
    /** Cover size in px – scales down on narrow containers */
    itemWidth?: number
    itemHeight?: number
    /** How far the side covers turn away, in degrees */
    angle?: number
    /** Mirror the covers on the floor */
    reflection?: boolean
    /** Title and subtitle of the front cover */
    caption?: boolean
    /** Previous / next buttons next to the caption */
    controls?: boolean
    /** A row of small position ticks under the caption */
    ticks?: boolean
    /** A soft click each time a new cover reaches the front */
    sound?: boolean
    ariaLabel?: string
  }>(),
  {
    index: undefined,
    defaultIndex: undefined,
    onSelect: undefined,
    itemWidth: 280,
    itemHeight: 280,
    angle: 50,
    reflection: true,
    caption: true,
    controls: true,
    ticks: true,
    sound: false,
    ariaLabel: "Cover flow",
  }
)

const emit = defineEmits<{
  /** A different cover reached the front, also while dragging */
  "update:index": [index: number]
}>()

defineSlots<{
  /** Any content instead of the image: artwork, a video, a product card. decorative: the reflection's copy */
  cover?: (props: { item: T; index: number; decorative: boolean }) => VNode[]
  /** Replaces the default caption (title and subtitle) */
  caption?: (props: { item: T; index: number }) => VNode[]
}>()

const VISIBLE = 7 // covers drawn on each side
const DRAG_PX = 110 // drag distance per cover, before scaling

const count = computed(() => props.items.length)
const last = computed(() => Math.max(count.value - 1, 0))
const clamp = (v: number) => Math.min(Math.max(v, 0), last.value)
const start = clamp(
  props.index ?? props.defaultIndex ?? Math.floor(last.value / 2)
)
const active = ref(start)
const dir = ref(1) // direction of travel, for the caption
const scale = ref(1)
const root = ref<HTMLDivElement>()
const cards: (HTMLDivElement | null)[] = []
// Motion state lives outside Vue's reactivity: pos follows target on a spring, painted every frame
const m = { pos: start, target: start, vel: 0, raf: 0, last: 0, active: start }

let reduced = false
let query: MediaQueryList | undefined
const onQuery = () => (reduced = query!.matches)

// A short, soft tick – made with Web Audio, no sound file
let audio: AudioContext | null = null
const tick = () => {
  const ctx = audio
  if (!ctx || ctx.state !== "running") return
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = "triangle"
  osc.frequency.setValueAtTime(2200, t)
  osc.frequency.exponentialRampToValueAtTime(900, t + 0.03)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.05, t + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + 0.05)
}
const wakeAudio = () => {
  if (!props.sound) return
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext
  if (!audio && Ctx) audio = new Ctx()
  if (audio?.state === "suspended") void audio.resume()
}

// Place every cover for the current (fractional) position
function paint() {
  const { pos } = m
  const a = props.angle
  const s = scale.value
  const w = props.itemWidth
  const gap = w * 0.78 * s // center cover to the first side cover
  const step = w * 0.27 * s // between side covers
  const depth = w * 0.7 * s
  cards.forEach((el, i) => {
    if (!el) return
    const d = i - pos
    const ad = Math.abs(d)
    if (ad > VISIBLE + 1) {
      el.style.visibility = "hidden"
      return
    }
    const t = Math.min(ad, 1) // 0 in front, 1 once fully turned
    const side = Math.sign(d)
    const x = side * (t * gap + Math.max(ad - 1, 0) * step)
    el.style.visibility = ""
    const k = 1 - t * 0.08 - Math.min(Math.max(ad - 1, 0), 4) * 0.015 // recede a little more with distance
    el.style.transform = `translate3d(${x}px, 0, ${-t * depth}px) rotateY(${-side * t * a}deg) scale(${k.toFixed(4)})`
    el.style.zIndex = String(1000 - Math.round(ad * 10))
    el.style.setProperty("--ui-cf-t", t.toFixed(3))
    el.style.setProperty(
      "--ui-cf-d",
      Math.min(Math.max(d, -1.5), 1.5).toFixed(3)
    ) // drives the image drift
    el.dataset.side = d < 0 ? "left" : "right"
  })
  const now = Math.round(Math.min(Math.max(pos, 0), count.value - 1))
  if (now !== m.active) {
    dir.value = now > m.active ? 1 : -1
    m.active = now
    active.value = now
    if (props.index !== undefined) emitted.push(now)
    emit("update:index", now)
    tick()
  }
}

// Spring toward the target; stops itself once settled
function run() {
  if (m.raf) return
  m.last = performance.now()
  const frame = (now: number) => {
    const dt = Math.min(now - m.last, 32) / 1000
    m.last = now
    const k = 190
    const c = 2 * Math.sqrt(k) * 0.92 // a hair under critical: settles with the faintest give
    m.vel += (k * (m.target - m.pos) - c * m.vel) * dt
    m.pos += m.vel * dt
    if (Math.abs(m.target - m.pos) < 0.0006 && Math.abs(m.vel) < 0.002) {
      m.pos = m.target
      m.vel = 0
      m.raf = 0
      paint()
      return
    }
    paint()
    m.raf = requestAnimationFrame(frame)
  }
  m.raf = requestAnimationFrame(frame)
}

function goTo(i: number) {
  m.target = Math.min(Math.max(Math.round(i), 0), count.value - 1)
  if (reduced) {
    m.pos = m.target
    m.vel = 0
    paint()
  } else run()
}

// Scale covers down when the container is narrow
let ro: ResizeObserver | undefined
const observe = () => {
  ro?.disconnect()
  const el = root.value!
  const fit = () =>
    (scale.value = Math.min(
      1,
      Math.max(0.5, el.clientWidth / (props.itemWidth * 3.2))
    ))
  fit()
  ro = new ResizeObserver(fit)
  ro.observe(el)
}
watch(() => props.itemWidth, observe, { flush: "post" })

// Trackpad / horizontal wheel scrubs; vertical scrolling stays with the page
let snapTimer = 0
const onWheel = (e: WheelEvent) => {
  const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX
  if (Math.abs(dx) <= Math.abs(e.deltaY) && !e.shiftKey) return
  e.preventDefault()
  wakeAudio()
  const unit = DRAG_PX * scale.value * 1.4
  m.target = Math.min(Math.max(m.target + dx / unit, -0.35), count.value - 1 + 0.35)
  run()
  window.clearTimeout(snapTimer)
  // Settle with the swipe's momentum: lean toward the direction it was going
  snapTimer = window.setTimeout(() => goTo(m.target + Math.sign(dx) * 0.3), 110)
}

onMounted(() => {
  observe()
  // After every render: items may have been reordered or resized (cheap – Vue renders only on a new front cover)
  paint()
  query = window.matchMedia("(prefers-reduced-motion: reduce)")
  reduced = query.matches
  query.addEventListener("change", onQuery)
  root.value!.addEventListener("wheel", onWheel, { passive: false })
})
onUpdated(paint)
onBeforeUnmount(() => {
  cancelAnimationFrame(m.raf)
  ro?.disconnect()
  query?.removeEventListener("change", onQuery)
  root.value?.removeEventListener("wheel", onWheel)
  window.clearTimeout(snapTimer)
  void audio?.close()
})

// Controlled index. While the row travels it reports every cover it passes; v-model hands each one back,
// a render later. Those echoes are skipped – only an index the row didn't report moves it
const emitted: number[] = []
watch(
  () => props.index,
  (index) => {
    if (index === undefined) return
    const echo = emitted.indexOf(index)
    if (echo >= 0) {
      emitted.splice(0, echo + 1)
      return
    }
    emitted.length = 0
    if (index !== Math.round(m.target)) goTo(index)
  },
  { immediate: true, flush: "post" }
)
// Keep the position valid when items are added or removed
watch(
  last,
  (l) => {
    if (m.target > l) goTo(l)
    else paint()
  },
  { flush: "post" }
)

// Drag and flick: the row follows the finger 1:1, a flick carries on, then it settles on a cover
let drag: {
  id: number
  x: number
  from: number
  moved: boolean
  hit: number | null
  samples: { x: number; t: number }[]
} | null = null

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0) return
  wakeAudio()
  const hit = (e.target as HTMLElement).closest<HTMLElement>("[data-cf-index]")
  drag = {
    id: e.pointerId,
    x: e.clientX,
    from: m.pos,
    moved: false,
    hit: hit ? Number(hit.dataset.cfIndex) : null,
    samples: [{ x: e.clientX, t: performance.now() }],
  }
}
function onPointerMove(e: PointerEvent) {
  const d = drag
  if (!d || d.id !== e.pointerId) return
  const dx = e.clientX - d.x
  const el = e.currentTarget as HTMLElement
  if (!d.moved) {
    if (Math.abs(dx) < 6) return
    d.moved = true
    el.setPointerCapture(e.pointerId)
    el.dataset.dragging = ""
  }
  cancelAnimationFrame(m.raf)
  m.raf = 0
  let p = d.from - dx / (DRAG_PX * scale.value)
  const max = count.value - 1
  if (p < 0) p = p * 0.3 // rubber band past the ends
  if (p > max) p = max + (p - max) * 0.3
  m.pos = m.target = p
  m.vel = 0
  d.samples.push({ x: e.clientX, t: performance.now() })
  if (d.samples.length > 6) d.samples.shift()
  paint()
}
function onPointerUp(e: PointerEvent) {
  const d = drag
  if (!d || d.id !== e.pointerId) return
  drag = null
  delete (e.currentTarget as HTMLElement).dataset.dragging
  if (!d.moved) {
    // A click: bring that cover to the front, or select it if it is already there
    if (d.hit === null) return
    if (d.hit === Math.round(m.target)) props.onSelect?.(props.items[d.hit], d.hit)
    else goTo(d.hit)
    return
  }
  const first = d.samples[0]
  const lastS = d.samples[d.samples.length - 1]
  const dt = Math.max(lastS.t - first.t, 1)
  const v = (-((lastS.x - first.x) / dt) * 1000) / (DRAG_PX * scale.value) // covers per second
  m.vel = reduced ? 0 : v
  let to = Math.round(m.pos + v * 0.18)
  // A quick flick always moves at least one cover
  if (Math.abs(v) > 0.8 && to === Math.round(d.from)) to += Math.sign(v)
  goTo(to)
}

function onKeydown(e: KeyboardEvent) {
  const cur = Math.round(m.target)
  const keys: Record<string, number> = {
    ArrowLeft: cur - 1,
    ArrowRight: cur + 1,
    Home: 0,
    End: last.value,
  }
  if (e.key in keys) {
    e.preventDefault()
    wakeAudio()
    goTo(keys[e.key])
  } else if (
    (e.key === "Enter" || e.key === " ") &&
    props.onSelect &&
    e.target === e.currentTarget
  ) {
    e.preventDefault()
    props.onSelect(props.items[cur], cur)
  }
}

const current = computed(() => props.items[active.value] as T | undefined)
const w = computed(() => Math.round(props.itemWidth * scale.value))
const h = computed(() => Math.round(props.itemHeight * scale.value))

// A picture that doesn't load leaves the plain cover instead of a broken image and its alt text
const hideBroken = (e: Event) =>
  ((e.currentTarget as HTMLImageElement).style.visibility = "hidden")
</script>

<template>
  <div
    class="ui-cf"
    :style="{ '--ui-cf-w': `${w}px`, '--ui-cf-h': `${h}px` }"
    :data-reflection="reflection || undefined"
  >
    <div
      ref="root"
      class="ui-cf__viewport"
      role="region"
      aria-roledescription="carousel"
      :aria-label="ariaLabel"
      tabindex="0"
      :data-selectable="onSelect ? '' : undefined"
      @keydown="onKeydown"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <div class="ui-cf__stage" :style="{ perspective: `${Math.round(1000 * scale)}px` }">
        <div
          v-for="(item, i) in items"
          :key="item.id"
          :ref="(el) => (cards[i] = el as HTMLDivElement | null)"
          class="ui-cf__item"
          :data-cf-index="i"
          :data-active="i === active || undefined"
          role="group"
          aria-roledescription="slide"
          :aria-label="`${i + 1} of ${count}${item.title ? `: ${item.title}` : ''}`"
          :aria-hidden="i !== active || undefined"
        >
          <div class="ui-cf__ground" aria-hidden="true" />
          <div class="ui-cf__card">
            <div class="ui-cf__media">
              <slot name="cover" :item="item" :index="i" :decorative="false">
                <img
                  v-if="item.image"
                  :src="item.image"
                  :alt="item.alt ?? item.title ?? ''"
                  :draggable="false"
                  loading="lazy"
                  decoding="async"
                  @error="hideBroken"
                />
              </slot>
            </div>
          </div>
          <div v-if="reflection" class="ui-cf__reflection" aria-hidden="true" inert>
            <div class="ui-cf__card">
              <div class="ui-cf__media">
                <slot name="cover" :item="item" :index="i" :decorative="true">
                  <img
                    v-if="item.image"
                    :src="item.image"
                    alt=""
                    :draggable="false"
                    loading="lazy"
                    decoding="async"
                    @error="hideBroken"
                  />
                </slot>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div v-if="caption || controls || ticks" class="ui-cf__footer">
      <div class="ui-cf__row">
        <button
          v-if="controls"
          type="button"
          class="ui-cf__nav"
          aria-label="Previous"
          :disabled="active === 0"
          @click="goTo(Math.round(m.target) - 1)"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3.5 5.5 8l4.5 4.5" />
          </svg>
        </button>
        <div v-if="caption" class="ui-cf__caption" aria-live="polite">
          <div :key="current?.id" class="ui-cf__caption-in" :data-dir="dir > 0 ? 'next' : 'prev'">
            <template v-if="current">
              <slot name="caption" :item="current" :index="active">
                <div v-if="current.title" class="ui-cf__title">{{ current.title }}</div>
                <div v-if="current.subtitle" class="ui-cf__subtitle">{{ current.subtitle }}</div>
              </slot>
            </template>
          </div>
        </div>
        <button
          v-if="controls"
          type="button"
          class="ui-cf__nav"
          aria-label="Next"
          :disabled="active === last"
          @click="goTo(Math.round(m.target) + 1)"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M6 3.5 10.5 8 6 12.5" />
          </svg>
        </button>
      </div>
      <!-- Up to 15 covers a tick each – beyond that a quiet count, ticks would run past the edge -->
      <div v-if="ticks && count > 15" class="ui-cf__counter" aria-hidden="true">
        {{ active + 1 }} / {{ count }}
      </div>
      <div v-if="ticks && count > 1 && count <= 15" class="ui-cf__ticks">
        <button
          v-for="(item, i) in items"
          :key="item.id"
          type="button"
          tabindex="-1"
          class="ui-cf__tick"
          :aria-label="`Show ${item.title ?? `cover ${i + 1}`}`"
          :aria-current="i === active || undefined"
          @click="goTo(i)"
        />
      </div>
    </div>
  </div>
</template>

<style>
.ui-cf {
  --ui-cf-ink: #171717;
  --ui-cf-muted: #8a8a8a;
  --ui-cf-card: #f1f1f1;
  --ui-cf-edge: rgba(0, 0, 0, 0.08);
  --ui-cf-dim: rgba(255, 255, 255, 0.24);
  --ui-cf-shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 10px 20px -12px rgba(0, 0, 0, 0.18);
  --ui-cf-reflect: 0.22;
  --ui-cf-ground: rgba(0, 0, 0, 0.16);
  --ui-cf-tick: rgba(0, 0, 0, 0.16);
  --ui-cf-nav: #ffffff;
  --ui-cf-nav-line: #e7e7e7;
  --ui-cf-focus: rgba(23, 23, 23, 0.25);
  --ui-cf-ease: cubic-bezier(0.22, 1, 0.36, 1);
  display: grid;
  gap: 4px;
  width: 100%;
  min-width: 0;
  font-family: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}

/* Soft fade on both sides, so the stacks run out instead of being cut off */
.ui-cf__viewport {
  position: relative;
  overflow: hidden;
  padding: calc(var(--ui-cf-h) * 0.08) 0 0;
  height: calc(var(--ui-cf-h) * 1.08);
  border-radius: 12px;
  outline: none;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent);
  mask-image: linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent);
}
.ui-cf[data-reflection] .ui-cf__viewport { height: calc(var(--ui-cf-h) * 1.4); }
.ui-cf__viewport[data-dragging] { cursor: grabbing; }
.ui-cf__viewport:focus-visible .ui-cf__item[data-active] .ui-cf__card {
  box-shadow: var(--ui-cf-shadow), 0 0 0 3px var(--ui-cf-focus);
}

.ui-cf__stage {
  position: relative;
  height: var(--ui-cf-h);
  transform-style: preserve-3d;
}
.ui-cf__item {
  position: absolute;
  top: 0;
  left: 50%;
  width: var(--ui-cf-w);
  height: var(--ui-cf-h);
  margin-left: calc(var(--ui-cf-w) / -2);
  transform-style: preserve-3d;
  will-change: transform;
}
.ui-cf__viewport[data-selectable] .ui-cf__item[data-active] { cursor: pointer; }
.ui-cf__card {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 12px;
  background: var(--ui-cf-card);
  box-shadow: var(--ui-cf-shadow);
}
.ui-cf__media {
  position: absolute;
  inset: 0 -8%;
  transform: translateX(calc(var(--ui-cf-d, 0) * -5%));
}
.ui-cf__media > img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}
/* A soft shadow on the floor that fades as a cover turns away */
.ui-cf__ground {
  position: absolute;
  left: 10%;
  right: 10%;
  bottom: -3px;
  height: 8px;
  border-radius: 50%;
  background: var(--ui-cf-ground);
  filter: blur(5px);
  opacity: calc(1 - var(--ui-cf-t, 0) * 0.7);
  pointer-events: none;
}
/* Hairline edge, a dim that grows as a cover turns away, and a sheen on the side facing the light */
.ui-cf__card::before,
.ui-cf__card::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}
.ui-cf__card::before {
  z-index: 2;
  box-shadow: inset 0 0 0 1px var(--ui-cf-edge);
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.22), transparent 45%);
  opacity: calc(var(--ui-cf-t, 0) * 0.9);
}
.ui-cf__item[data-side="right"] .ui-cf__card::before {
  background: linear-gradient(270deg, rgba(255, 255, 255, 0.22), transparent 45%);
}
.ui-cf__card::after {
  z-index: 1;
  background: var(--ui-cf-dim);
  opacity: var(--ui-cf-t, 0);
}

/* The floor: a flipped copy that fades out – a mask, so it works on any background */
.ui-cf__reflection {
  position: absolute;
  top: 100%;
  left: 0;
  width: 100%;
  height: 32%;
  margin-top: 2px;
  overflow: hidden;
  pointer-events: none;
  -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, var(--ui-cf-reflect)), transparent 85%);
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, var(--ui-cf-reflect)), transparent 85%);
}
.ui-cf__reflection > .ui-cf__card {
  height: var(--ui-cf-h);
  transform: scaleY(-1);
  transform-origin: 50% calc(var(--ui-cf-h) / 2);
  box-shadow: none;
}
.ui-cf__reflection > .ui-cf__card {
  position: absolute;
  bottom: auto;
  top: 0;
}

/* Caption with previous / next on either side, position ticks below */
.ui-cf__footer {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: center;
  gap: 14px;
  margin-top: calc(var(--ui-cf-h) * -0.04);
}
.ui-cf:not([data-reflection]) .ui-cf__footer { margin-top: 12px; }
.ui-cf__row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  min-height: 44px;
}
.ui-cf__counter { color: var(--ui-cf-muted); font-size: 12px; line-height: 14px; font-variant-numeric: tabular-nums; }
.ui-cf__ticks {
  display: flex;
  align-items: center;
  gap: 2px;
}
.ui-cf__tick {
  display: grid;
  place-items: center;
  width: 14px;
  height: 14px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}
.ui-cf__tick::before {
  content: "";
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--ui-cf-tick);
  transition: width 320ms var(--ui-cf-ease), background-color 200ms ease;
}
.ui-cf__tick[aria-current]::before {
  width: 14px;
  background: var(--ui-cf-ink);
}
.ui-cf__tick:hover::before { background: var(--ui-cf-muted); }
.ui-cf__tick[aria-current]:hover::before { background: var(--ui-cf-ink); }
.ui-cf__caption {
  display: grid;
  min-width: min(220px, 50vw);
  text-align: center;
}
.ui-cf__caption-in { animation: ui-cf-in 420ms var(--ui-cf-ease) both; }
.ui-cf__caption-in[data-dir="prev"] { animation-name: ui-cf-in-prev; }
.ui-cf__title {
  color: var(--ui-cf-ink);
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.35;
}
.ui-cf__subtitle {
  color: var(--ui-cf-muted);
  font-size: 13px;
  line-height: 1.4;
}
.ui-cf__nav {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: var(--ui-cf-nav);
  box-shadow: inset 0 0 0 1px var(--ui-cf-nav-line), 0 1px 2px rgba(0, 0, 0, 0.05);
  color: var(--ui-cf-ink);
  cursor: pointer;
  transition: transform 160ms var(--ui-cf-ease), opacity 160ms ease;
}
.ui-cf__nav:active { transform: scale(0.92); }
.ui-cf__nav:disabled { opacity: 0.35; cursor: default; transform: none; }
.ui-cf__nav:focus-visible { outline: 2px solid var(--ui-cf-focus); outline-offset: 2px; }
.ui-cf__nav svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
@media (pointer: coarse) {
  .ui-cf__nav { width: 40px; height: 40px; }
}

/* The caption rises in from the direction of travel */
@keyframes ui-cf-in {
  from { opacity: 0; transform: translate(14px, 4px); filter: blur(3px); }
  to { opacity: 1; transform: none; filter: none; }
}
@keyframes ui-cf-in-prev {
  from { opacity: 0; transform: translate(-14px, 4px); filter: blur(3px); }
  to { opacity: 1; transform: none; filter: none; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-cf__caption-in { animation: none; }
  .ui-cf__media { transform: none; }
  .ui-cf__tick::before { transition: none; }
  .ui-cf__nav { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-cf {
  --ui-cf-ink: #ededed;
  --ui-cf-muted: #8f8f8f;
  --ui-cf-card: #1d1d20;
  --ui-cf-edge: rgba(255, 255, 255, 0.1);
  --ui-cf-dim: rgba(0, 0, 0, 0.5);
  --ui-cf-shadow: 0 1px 2px rgba(0, 0, 0, 0.3), 0 12px 24px -14px rgba(0, 0, 0, 0.6);
  --ui-cf-reflect: 0.3;
  --ui-cf-ground: rgba(0, 0, 0, 0.45);
  --ui-cf-tick: rgba(255, 255, 255, 0.2);
  --ui-cf-nav: #1d1d20;
  --ui-cf-nav-line: rgba(255, 255, 255, 0.1);
  --ui-cf-focus: rgba(255, 255, 255, 0.35);
}
</style>
