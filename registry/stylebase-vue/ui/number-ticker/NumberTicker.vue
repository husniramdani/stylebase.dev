<script lang="ts">
type Part = { key: string; digit: number } | { key: string; char: string }

/** "$48,240" → parts keyed from the right, so the ones column keeps its identity when the number grows */
function split(text: string): Part[] {
  const chars = Array.from(text)
  const parts: Part[] = []
  let d = 0
  let s = 0
  for (let i = chars.length - 1; i >= 0; i--) {
    const c = chars[i]
    if (c >= "0" && c <= "9")
      parts.unshift({ key: `d${d++}`, digit: c.charCodeAt(0) - 48 })
    else parts.unshift({ key: `s${s++}`, char: c })
  }
  return parts
}

const mod10 = (n: number) => ((n % 10) + 10) % 10
const ease = (t: number) => 1 - Math.pow(1 - t, 4)
/** Position → transform; the stack holds 0–9 plus a trailing 0, so 9 → 0 rolls seamlessly */
const place = (el: HTMLElement, pos: number) => {
  el.style.transform = `translateY(${(-mod10(pos) / 11) * 100}%)`
}

type Roll = { pos: number; from: number; to: number }

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
</script>

<script setup lang="ts">
/*
 * Number Ticker – animated numbers like an odometer, a single self-contained component.
 * Every digit is a small vertical column that rolls to its new value: up when the number grows, down when it
 * shrinks. On first view it counts in from zero. Formatting comes from Intl.NumberFormat, so currency signs,
 * separators and percent signs stay put while only the digits move. The styles are in the <style> block below.
 */
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from "vue"

const props = withDefaults(
  defineProps<{
    /** The number to show */
    value: number
    /** Intl.NumberFormat options, e.g. { style: "currency", currency: "USD" } */
    format?: Intl.NumberFormatOptions
    /** Locale for formatting, e.g. "en-US" – defaults to the browser's */
    locale?: string
    /** Length of a roll in ms */
    duration?: number
    /** Wait before the first count-in, in ms */
    delay?: number
  }>(),
  { format: undefined, locale: undefined, duration: 900, delay: 0 }
)

// NaN or ∞ (no data yet, a division by zero) shows a dash instead of the raw word.
// A new format object with the same options gives the same text, so nothing rolls.
const text = computed(() =>
  Number.isFinite(props.value)
    ? new Intl.NumberFormat(props.locale, props.format).format(props.value)
    : "–"
)
const parts = computed(() => split(text.value))

const root = ref<HTMLSpanElement | null>(null)
const rolls = new Map<string, Roll>()
const stacks = new Map<string, HTMLElement>()
let prev = 0
let up = true
let mounted = false
const started = ref(false)

// Columns that show up after the first render slide in (e.g. 9,999 → 10,000)
const entering = shallowRef(new Set<string>())
let seen = new Set<string>()
watch(
  parts,
  (list) => {
    const keysNow = new Set(
      list.filter((p) => "digit" in p).map((p) => p.key)
    )
    const next = new Set(entering.value)
    for (const k of keysNow) if (mounted && !seen.has(k)) next.add(k)
    for (const k of next) if (!keysNow.has(k)) next.delete(k)
    seen = keysNow
    entering.value = next
  },
  { immediate: true }
)

function setStack(key: string, el: unknown) {
  if (!el) {
    stacks.delete(key)
    return
  }
  stacks.set(key, el as HTMLElement)
  place(el as HTMLElement, rolls.get(key)?.pos ?? 0)
}

// Start once the number scrolls into view
let io: IntersectionObserver | undefined
let startTimer = 0
onMounted(() => {
  mounted = true
  const el = root.value
  if (!el || typeof IntersectionObserver === "undefined") {
    started.value = true
    return
  }
  const observer = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return
      observer.disconnect()
      startTimer = window.setTimeout(
        () => (started.value = true),
        props.delay
      )
    },
    { threshold: 0.3 }
  )
  observer.observe(el)
  io = observer
})

// Roll every digit column to its new value
let raf = 0
watch(
  [parts, started, () => props.value, () => props.duration],
  () => {
    cancelAnimationFrame(raf)
    if (!started.value) return
    // Same value again (e.g. a format change) keeps the last direction
    if (props.value !== prev) up = props.value > prev
    prev = props.value
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const keys = new Set<string>()

    for (const p of parts.value) {
      if (!("digit" in p)) continue
      keys.add(p.key)
      const r = rolls.get(p.key) ?? { pos: 0, from: 0, to: 0 }
      const delta = up ? mod10(p.digit - r.pos) : -mod10(r.pos - p.digit)
      r.from = r.pos
      r.to = r.pos + delta
      if (reduce) r.pos = r.from = r.to
      rolls.set(p.key, r)
    }
    for (const k of rolls.keys()) if (!keys.has(k)) rolls.delete(k)

    const apply = () => {
      for (const [k, r] of rolls) {
        const el = stacks.get(k)
        if (el) place(el, r.pos)
      }
    }
    if (reduce) return apply()

    const t0 = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / props.duration)
      const e = ease(t)
      for (const r of rolls.values()) r.pos = r.from + (r.to - r.from) * e
      apply()
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  },
  { flush: "post" }
)

onBeforeUnmount(() => {
  io?.disconnect()
  clearTimeout(startTimer)
  cancelAnimationFrame(raf)
})
</script>

<template>
  <span ref="root" class="ui-nt" aria-live="polite">
    <span class="ui-nt__sr">{{ text }}</span>
    <span class="ui-nt__track" aria-hidden="true">
      <template v-for="p in parts" :key="p.key">
        <span
          v-if="'digit' in p"
          class="ui-nt__col"
          :data-enter="entering.has(p.key) || undefined"
        >
          <span :ref="(el) => setStack(p.key, el)" class="ui-nt__stack">
            <span v-for="(n, i) in DIGITS" :key="i" class="ui-nt__cell">{{
              n
            }}</span>
          </span>
        </span>
        <span v-else class="ui-nt__static">{{ p.char }}</span>
      </template>
    </span>
  </span>
</template>

<style>
.ui-nt {
  --ui-nt-lh: 1.15em;
  --ui-nt-ease: cubic-bezier(0.22, 1, 0.36, 1);
  position: relative;
  display: inline-flex;
  line-height: var(--ui-nt-lh);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ui-nt__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.ui-nt__track {
  display: inline-flex;
  align-items: flex-start;
  height: var(--ui-nt-lh);
  line-height: var(--ui-nt-lh);
}
.ui-nt__col {
  display: inline-block;
  height: var(--ui-nt-lh);
  overflow: hidden;
  /* Soft top and bottom edges while digits pass through */
  -webkit-mask-image: linear-gradient(transparent, #000 14%, #000 86%, transparent);
  mask-image: linear-gradient(transparent, #000 14%, #000 86%, transparent);
}
.ui-nt__col[data-enter] { animation: ui-nt-in 450ms var(--ui-nt-ease) both; }
.ui-nt__stack {
  display: flex;
  flex-direction: column;
  will-change: transform;
}
.ui-nt__cell,
.ui-nt__static {
  display: block;
  height: var(--ui-nt-lh);
  text-align: center;
}
.ui-nt__static { white-space: pre; }

@keyframes ui-nt-in {
  from { opacity: 0; transform: translateY(-35%); }
}
@media (prefers-reduced-motion: reduce) {
  .ui-nt__col[data-enter] { animation: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html>.
   The ticker inherits its color, so nothing needs to change here. */
:where(.dark, [data-theme="dark"]) .ui-nt {
  --ui-nt-lh: 1.15em;
}
</style>
