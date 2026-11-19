<script lang="ts">
export type FilterOption = { id: string; label: string }

export type FilterGroup = {
  id: string
  label: string
  options: FilterOption[]
  /** Put in front of the option on its chip, e.g. "Score: " → "Score: 80–90" */
  chipPrefix?: string
}

/** Picked option ids per group id */
export type FilterValue = Record<string, string[]>
</script>

<script setup lang="ts">
/*
 * Filter Menu (Clean) – grouped filters with chips, in a single self-contained component.
 * Clean style: no tray – one white card with hairline shadows, gray tab-like chips on one line ("+N" for the rest),
 * quiet rows with a subtle hover, blue checkboxes and the keyboard hints as the card's last row.
 * Active filters sit on top as removable chips; below, collapsible groups list their options as checkboxes
 * with a count of what's picked. Arrow keys move through groups and options, Enter or Space picks,
 * ← and → fold a group. Heights glide when groups open or chips come and go.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@ui-sdk/vue/accordion"
import { checkbox } from "@ui-sdk/core/checkbox"
import { createParts } from "@ui-sdk/vue/primitive"

/** UI SDK's checkbox as one button, without the hidden form input its Checkbox adds */
const Check = createParts(checkbox, { root: "button", indicator: "span" }).Root

type Row =
  | { kind: "group"; group: FilterGroup; gi: number }
  | { kind: "option"; group: FilterGroup; option: FilterOption; gi: number; oi: number }

/** Gap between chips, in px – matches the CSS */
const CHIP_GAP = 4

const props = withDefaults(
  defineProps<{
    groups: FilterGroup[]
    /** The picked filters – bind it with v-model; leave it unbound and set defaultValue */
    modelValue?: FilterValue
    /** Starting value when unbound */
    defaultValue?: FilterValue
    /** Groups that start open – by default the first one */
    defaultOpen?: string[]
    title?: string
    /** Show the keyboard hints as the last row of the card */
    hints?: boolean
  }>(),
  {
    modelValue: undefined,
    defaultValue: () => ({}),
    defaultOpen: undefined,
    title: "Filters",
    hints: true,
  }
)

const emit = defineEmits<{
  /** The new filters after every change – also when unbound */
  "update:modelValue": [value: FilterValue]
}>()

// Gaps, groups without an options list and options without a label are skipped; ids stay as given
const groups = computed(() =>
  (Array.isArray(props.groups) ? props.groups : [])
    .filter((g): g is FilterGroup => !!g && typeof g === "object")
    .map((g) => ({
      ...g,
      label: String(g.label ?? ""),
      options: (Array.isArray(g.options) ? g.options : [])
        .filter((o): o is FilterOption => !!o && typeof o === "object")
        .map((o) => ({ ...o, label: String(o.label ?? "") })),
    }))
)
const inner = ref<FilterValue>(props.defaultValue)
const picked = computed(() => props.modelValue ?? inner.value)
const open = ref(new Set(props.defaultOpen ?? groups.value.slice(0, 1).map((g) => g.id)))
const focus = ref<string | null>(null)
const listRef = ref<HTMLDivElement | null>(null)
const chipsOuter = ref<HTMLDivElement | null>(null)
const chipsInner = ref<HTMLDivElement | null>(null)
const measure = ref<HTMLDivElement | null>(null)
const fit = ref(Infinity)

function commit(next: FilterValue) {
  if (props.modelValue === undefined) inner.value = next
  emit("update:modelValue", next)
}
// Only lists count – a string or a stray value in the value picks nothing
const pickedIn = (g: string) => (Array.isArray(picked.value[g]) ? picked.value[g] : [])
const isOn = (g: string, o: string) => pickedIn(g).includes(o)
function toggle(g: string, o: string) {
  const cur = pickedIn(g)
  commit({ ...picked.value, [g]: cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o] })
}
function toggleGroup(g: string) {
  const next = new Set(open.value)
  if (next.has(g)) next.delete(g)
  else next.add(g)
  open.value = next
}

// Chips in the order of the groups and their options – one per picked id, even if an id repeats
const chips = computed(() => {
  const seen = new Set<string>()
  return groups.value.flatMap((g) =>
    g.options
      .filter(
        (o) =>
          isOn(g.id, o.id) &&
          !seen.has(`${g.id}\u0000${o.id}`) &&
          !!seen.add(`${g.id}\u0000${o.id}`)
      )
      .map((o) => ({ group: g, option: o, label: `${g.chipPrefix ?? ""}${o.label}` }))
  )
})
const chipKey = computed(() =>
  chips.value.map((c) => `${c.group.id}:${c.option.id}:${c.label}`).join("|")
)

// One line only: as many chips as fit, the rest hide behind "+N".
// A hidden copy of the chips (plus a "+99" sample) is measured to know their widths before they are placed.
let unfit: (() => void) | null = null
function fitChips() {
  unfit?.()
  unfit = null
  const row = chipsInner.value
  const list = measure.value
  if (!row || !list) return
  const place = () => {
    const widths = [...list.children].map((el) => (el as HTMLElement).offsetWidth + CHIP_GAP)
    const more = widths.pop() ?? 0
    const style = getComputedStyle(row)
    const room =
      row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) + CHIP_GAP
    let used = 0
    let n = 0
    for (; n < widths.length; n++) {
      const rest = n + 1 < widths.length ? more : 0
      if (used + widths[n] + rest > room) break
      used += widths[n]
    }
    fit.value = n
  }
  place()
  const ro = new ResizeObserver(place)
  ro.observe(row)
  unfit = () => ro.disconnect()
}
watch(chipKey, fitChips, { flush: "post" })

// The chips' outer box follows the inner box's height, with a transition after the first frame
let unsmooth: (() => void) | null = null
onMounted(() => {
  fitChips()
  const o = chipsOuter.value
  const i = chipsInner.value
  if (!o || !i) return
  const sync = () => {
    o.style.height = `${i.offsetHeight}px`
  }
  sync()
  const ro = new ResizeObserver(sync)
  ro.observe(i)
  const frame = requestAnimationFrame(() => o.setAttribute("data-smooth", ""))
  unsmooth = () => {
    ro.disconnect()
    cancelAnimationFrame(frame)
  }
})
onBeforeUnmount(() => {
  unfit?.()
  unsmooth?.()
})

const shown = computed(() => chips.value.slice(0, fit.value))
const hidden = computed(() => chips.value.slice(fit.value))
const hiddenText = () => hidden.value.map((c) => c.label).join(", ")

// Everything the arrow keys can reach, top to bottom
// Keys come from positions, so groups or options that share an id stay reachable
const rows = (): Row[] =>
  groups.value.flatMap((g, gi) => [
    { kind: "group", group: g, gi } as Row,
    ...(open.value.has(g.id)
      ? g.options.map((o, oi) => ({ kind: "option", group: g, option: o, gi, oi }) as Row)
      : []),
  ])
const keyOf = (r: Row) => (r.kind === "group" ? `g:${r.gi}` : `o:${r.gi}:${r.oi}`)

function moveTo(key: string) {
  focus.value = key
  listRef.value?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus()
}

function onKeydown(e: KeyboardEvent) {
  const all = rows()
  const i = all.findIndex((r) => keyOf(r) === focus.value)
  const row = all[i]
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault()
    const next =
      all[Math.max(0, Math.min(all.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))] ?? all[0]
    moveTo(keyOf(next))
  } else if (e.key === "Home" || e.key === "End") {
    e.preventDefault()
    moveTo(keyOf(all[e.key === "Home" ? 0 : all.length - 1]))
  } else if (row && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
    e.preventDefault()
    const g = row.group.id
    if (e.key === "ArrowRight" && !open.value.has(g)) toggleGroup(g)
    if (e.key === "ArrowLeft") {
      if (open.value.has(g)) toggleGroup(g)
      moveTo(`g:${row.gi}`)
    }
  } else if (row && (e.key === "Enter" || e.key === " ")) {
    // Presses the row at once, as the key goes down: UI SDK folds the group or checks the option
    e.preventDefault()
    listRef.value?.querySelector<HTMLElement>(`[data-key="${CSS.escape(keyOf(row))}"]`)?.click()
  }
}

// The accordion knows the groups by position, so groups that share an id still fold together
const openItems = computed(() =>
  groups.value.flatMap((g, gi) => (open.value.has(g.id) ? [String(gi)] : []))
)
function onOpenItems(next: string[]) {
  const was = openItems.value
  groups.value.forEach((g, gi) => {
    if (next.includes(String(gi)) !== was.includes(String(gi))) toggleGroup(g.id)
  })
}
// The groups' element: the accordion's root, which needs it too
function setList(el: unknown, own: unknown) {
  listRef.value = el as HTMLDivElement | null
  if (typeof own === "function") own(el)
}
// Enter checks the option (the menu's own key above), instead of UI SDK's submitting a form around it
const noSubmit = (e: KeyboardEvent) => e.key === "Enter" && e.preventDefault()

const countOf = (g: FilterGroup) =>
  new Set(pickedIn(g.id).filter((id) => g.options.some((o) => o.id === id))).size

const listRow = () => listRef.value?.querySelector<HTMLElement>('[tabindex="0"]')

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
</script>

<template>
  <!-- Clear all turning off, or the last chip's × going away, hands the focus to the list -->
  <div class="ui-fmc" @focusout="keepFocus($event, listRow)">
    <div class="ui-fmc__head">
      <span class="ui-fmc__title" dir="auto" :title="title">{{ title }}</span>
      <button type="button" class="ui-fmc__clear" :disabled="chips.length === 0" @click="commit({})">
        Clear all
      </button>
    </div>

    <!-- Active filters on one line – the box glides to its new height as the line appears or goes -->
    <div ref="chipsOuter" class="ui-fmc__chips-outer">
      <div
        ref="chipsInner"
        class="ui-fmc__chips"
        :data-empty="chips.length === 0 || undefined"
        aria-live="polite"
      >
        <!-- Hidden copy, only to measure how many chips fit on the line -->
        <div ref="measure" class="ui-fmc__measure" aria-hidden="true">
          <span v-for="(c, i) in chips" :key="i" class="ui-fmc__chip">
            <span class="ui-fmc__chip-label">{{ c.label }}</span>
            <span class="ui-fmc__chip-x" />
          </span>
          <span class="ui-fmc__chip ui-fmc__more">+99</span>
        </div>
        <span v-for="(c, i) in shown" :key="i" class="ui-fmc__chip">
          <span class="ui-fmc__chip-label" dir="auto" :title="c.label">{{ c.label }}</span>
          <button
            type="button"
            class="ui-fmc__chip-x"
            :aria-label="`Remove ${c.label}`"
            @click="toggle(c.group.id, c.option.id)"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
            </svg>
          </button>
        </span>
        <span
          v-if="hidden.length > 0"
          class="ui-fmc__chip ui-fmc__more"
          :title="hiddenText()"
          :aria-label="`${hidden.length} more: ${hiddenText()}`"
        >
          <span :key="hidden.length" class="ui-fmc__roll">+{{ hidden.length }}</span>
        </span>
      </div>
    </div>

    <!-- Closed panels stay in the page, shown as zero height, so they fold with the CSS grid animation -->
    <Accordion multiple keep-mounted :value="openItems" @value-change="onOpenItems">
      <template #render="{ props: part }">
        <div
          v-bind="part"
          :ref="(el) => setList(el, part.ref)"
          class="ui-fmc__groups"
          @keydown="onKeydown"
        >
          <AccordionItem v-for="(g, gi) in groups" :key="`${g.id}#${gi}`" :value="String(gi)">
            <template #render="{ props: item }">
              <section v-bind="item" class="ui-fmc__group">
                <AccordionTrigger
                  class="ui-fmc__group-head"
                  :data-key="`g:${gi}`"
                  :tabindex="focus === `g:${gi}` || (focus === null && gi === 0) ? 0 : -1"
                  @focus="focus = `g:${gi}`"
                >
                  <svg class="ui-fmc__chevron" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M4.5 6.25 8 9.75l3.5-3.5" />
                  </svg>
                  <span class="ui-fmc__group-label" dir="auto" :title="g.label">{{ g.label }}</span>
                  <span class="ui-fmc__group-count">{{ g.options.length.toLocaleString("en-US") }}</span>
                  <span class="ui-fmc__group-picked" aria-live="polite">
                    <span v-if="countOf(g) > 0" :key="countOf(g)" class="ui-fmc__roll">{{
                      `${countOf(g)} filter${countOf(g) === 1 ? "" : "s"}`
                    }}</span>
                  </span>
                </AccordionTrigger>
                <!-- Opens and closes by animating its grid row from 0 to the content height. It keeps its own name,
                     so it isn't hidden or labelled by the whole trigger row -->
                <AccordionPanel>
                  <template #render="{ props: panel }">
                    <div
                      v-bind="{ ...panel, hidden: undefined, 'aria-labelledby': undefined }"
                      class="ui-fmc__panel"
                      role="group"
                      :aria-label="g.label"
                    >
                      <div class="ui-fmc__panel-inner">
                        <Check
                          v-for="(o, oi) in g.options"
                          :key="`${o.id}#${oi}`"
                          :checked="isOn(g.id, o.id)"
                          :data-key="`o:${gi}:${oi}`"
                          @checked-change="toggle(g.id, o.id)"
                          @focus="focus = `o:${gi}:${oi}`"
                          @keydown="noSubmit"
                        >
                          <template #render="{ props: box }">
                            <button
                              v-bind="box"
                              class="ui-fmc__option"
                              :tabindex="open.has(g.id) && focus === `o:${gi}:${oi}` ? 0 : -1"
                            >
                              <span class="ui-fmc__box" aria-hidden="true">
                                <svg viewBox="0 0 16 16">
                                  <path d="m4.25 8.25 2.5 2.5 5-5.5" />
                                </svg>
                              </span>
                              <span class="ui-fmc__option-label" dir="auto" :title="o.label">{{ o.label }}</span>
                            </button>
                          </template>
                        </Check>
                      </div>
                    </div>
                  </template>
                </AccordionPanel>
              </section>
            </template>
          </AccordionItem>
        </div>
      </template>
    </Accordion>

    <!-- The last row of the card, under a hairline -->
    <div v-if="hints" class="ui-fmc__hints" aria-hidden="true">
      <span class="ui-fmc__hint">
        <kbd>↑</kbd>
        <kbd>↓</kbd>
        <span>to navigate</span>
      </span>
      <span class="ui-fmc__hint">
        <kbd>↵</kbd>
        <span>to select</span>
      </span>
    </div>
  </div>
</template>

<style>
/* Colors and motion as variables – override them on .ui-fmc */
.ui-fmc {
  --ui-fmc-card: #ffffff;
  --ui-fmc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-fmc-strong: var(--sb-main, #000000);
  --ui-fmc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-fmc-muted: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-fmc-faint: var(--sb-placeholder, rgba(0, 0, 0, 0.27));
  --ui-fmc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-fmc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-fmc-fill: rgba(0, 0, 0, 0.06);
  --ui-fmc-fill-strong: rgba(0, 0, 0, 0.1);
  --ui-fmc-wash: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-fmc-box-ring: var(--sb-border-strong, rgba(0, 0, 0, 0.22));
  --ui-fmc-accent: rgba(0, 96, 226, 0.765);
  --ui-fmc-check: #ffffff;
  --ui-fmc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  --ui-fmc-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-fmc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  --ui-fmc-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  box-sizing: border-box;
  width: 100%;
  max-width: 400px;
  container-type: inline-size;
  overflow: hidden;
  border-radius: var(--sb-radius-lg, 10px);
  background: var(--sb-surface, var(--ui-fmc-card));
  box-shadow: var(--sb-shadow-card, var(--ui-fmc-shadow));
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--ui-fmc-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-fmc *, .ui-fmc *::before, .ui-fmc *::after { box-sizing: border-box; }
:where(.ui-fmc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where(.ui-fmc) svg { display: block; flex: none; }
.ui-fmc button:focus-visible { outline: 2px solid var(--ui-fmc-focus); outline-offset: 2px; }

/* ---------- Header ---------- */

.ui-fmc__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 10px 8px 16px; }
.ui-fmc__title { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-align: start; font-size: 15px; line-height: 24px; font-weight: 500; color: var(--ui-fmc-strong); }
/* Clear all: a quiet ghost button */
.ui-fmc__clear {
  flex: none;
  height: 28px;
  padding: 0 8px !important;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  font-size: 13px;
  font-weight: 500;
  color: var(--ui-fmc-text);
  transition: color 160ms ease, background-color 160ms ease;
}
.ui-fmc__clear:hover:not(:disabled) { background: var(--ui-fmc-wash); color: var(--ui-fmc-ink); }
.ui-fmc__clear:disabled { color: var(--ui-fmc-faint); cursor: default; }

/* ---------- Chips: one line, the rest go into "+N" ---------- */

.ui-fmc__chips-outer { overflow: hidden; }
.ui-fmc__chips-outer[data-smooth] { transition: height 320ms var(--ui-fmc-ease); }
.ui-fmc__chips { position: relative; display: flex; flex-wrap: nowrap; gap: 4px; padding: 0 16px 12px; overflow: hidden; }
.ui-fmc__chips[data-empty] { padding-bottom: 0; }
.ui-fmc__measure { position: absolute; top: 0; left: 0; display: flex; gap: 4px; width: max-content; visibility: hidden; pointer-events: none; }
.ui-fmc__chip {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 2px;
  height: 24px;
  padding: 0 3px 0 8px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  background: var(--sb-subtle, var(--ui-fmc-fill));
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  color: var(--ui-fmc-ink);
  white-space: nowrap;
  animation: ui-fmc-chip-in 260ms var(--ui-fmc-ease) both;
}
.ui-fmc__chip-label { min-width: 0; max-width: 180px; overflow: hidden; text-overflow: ellipsis; }
.ui-fmc__chip-x {
  display: grid;
  place-items: center;
  flex: none;
  width: 18px;
  height: 18px;
  border-radius: calc(var(--sb-radius-sm, 5px) - 1px);
  color: var(--ui-fmc-icon);
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-fmc__chip-x:hover { background: var(--ui-fmc-fill); color: var(--ui-fmc-ink); }
.ui-fmc__chip-x svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.4; stroke-linecap: round; }
.ui-fmc__more { padding: 0 8px; color: var(--ui-fmc-text); font-variant-numeric: tabular-nums; cursor: default; }
.ui-fmc__roll { display: inline-block; animation: ui-fmc-roll 300ms var(--ui-fmc-ease) both; }

/* ---------- Groups ---------- */

.ui-fmc__groups { display: grid; grid-template-columns: minmax(0, 1fr); padding: 4px; border-top: 0.5px solid var(--ui-fmc-line); }
.ui-fmc__group-head {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 32px;
  padding: 0 8px !important;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  /* Hover comes in crisp and fades out when the pointer moves on */
  transition: background-color 140ms ease;
}
.ui-fmc__group-head:hover { background: var(--ui-fmc-wash); transition-duration: 90ms; }
.ui-fmc__group-head:focus-visible, .ui-fmc__option:focus-visible { outline-offset: -2px; }
.ui-fmc__chevron {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: var(--ui-fmc-icon);
  stroke-width: 1.1;
  stroke-linecap: round;
  stroke-linejoin: round;
  transform: rotate(-90deg);
  transition: transform 260ms var(--ui-fmc-ease);
}
.ui-fmc__group[data-open] .ui-fmc__chevron { transform: none; }
.ui-fmc__group-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; text-align: start; font-weight: 500; color: var(--ui-fmc-ink); white-space: nowrap; }
.ui-fmc__group-count { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-fmc-faint); font-variant-numeric: tabular-nums; }
.ui-fmc__group-picked { display: inline-flex; flex: none; margin-left: auto; overflow: hidden; font-size: 12px; line-height: 16px; color: var(--ui-fmc-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }

.ui-fmc__panel {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 320ms var(--ui-fmc-ease);
}
.ui-fmc__group[data-open] .ui-fmc__panel { grid-template-rows: 1fr; }
.ui-fmc__panel-inner {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-height: 0;
  overflow: hidden;
  padding: 0;
  opacity: 0;
  transition: opacity 220ms ease, padding 320ms var(--ui-fmc-ease);
}
.ui-fmc__group[data-open] .ui-fmc__panel-inner { opacity: 1; padding: 0 0 4px; }
/* A long list scrolls inside the open group, so the card keeps a sane height */
.ui-fmc__group[data-open] .ui-fmc__panel-inner { max-height: 320px; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain; }

/* Options sit under the group's label, the checkbox lined up with its text */
.ui-fmc__option {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 32px;
  padding: 0 8px 0 32px !important;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  color: var(--ui-fmc-ink);
  transition: background-color 140ms ease;
}
.ui-fmc__option:hover { background: var(--ui-fmc-wash); transition-duration: 90ms; }
.ui-fmc__option-label { min-width: 0; text-align: start; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
/* Checkbox: 14px with a hairline, blue when picked; the check draws itself in */
.ui-fmc__box {
  display: grid;
  place-items: center;
  flex: none;
  width: 14px;
  height: 14px;
  border-radius: 4px;
  background: var(--ui-fmc-card);
  box-shadow: inset 0 0 0 0.5px var(--ui-fmc-box-ring), 0 1px 1px 0 rgba(0, 0, 0, 0.04);
  transition: background-color 160ms ease, box-shadow 160ms ease;
}
.ui-fmc__box svg {
  width: 12px;
  height: 12px;
  fill: none;
  stroke: var(--ui-fmc-check);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 12;
  stroke-dashoffset: 12;
  transition: stroke-dashoffset 240ms var(--ui-fmc-ease);
}
.ui-fmc__option[aria-checked="true"] .ui-fmc__box { background: var(--ui-fmc-accent); box-shadow: none; }
.ui-fmc__option[aria-checked="true"] .ui-fmc__box svg { stroke-dashoffset: 0; transition-delay: 40ms; }

/* ---------- Keyboard hints: the last row of the card ---------- */

.ui-fmc__hints {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 32px;
  padding: 0 12px;
  border-top: 0.5px solid var(--ui-fmc-line);
  font-size: 12px;
  line-height: 16px;
  color: var(--ui-fmc-muted);
}
.ui-fmc__hint { display: inline-flex; align-items: center; gap: 2px; white-space: nowrap; }
.ui-fmc__hint > span { margin-left: 4px; }
.ui-fmc kbd {
  display: inline-grid;
  place-items: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: calc(var(--sb-radius-sm, 5px) - 1px);
  background: var(--ui-fmc-card);
  box-shadow: var(--ui-fmc-shadow);
  font-family: inherit;
  font-size: 10px;
  line-height: 16px;
  font-weight: 500;
  color: var(--ui-fmc-text);
}

@keyframes ui-fmc-chip-in { from { opacity: 0; transform: scale(0.9); } }
@keyframes ui-fmc-roll { from { opacity: 0; transform: translateY(60%); } to { opacity: 1; transform: none; } }

/* Narrow: a bit less side padding, shorter chips */
@container (max-width: 320px) {
  .ui-fmc__head { padding-left: 14px; }
  .ui-fmc__chips { padding-left: 14px; padding-right: 14px; }
  .ui-fmc__chip-label { max-width: 132px; }
}
/* Touch screens: taller rows and buttons */
@media (hover: none) and (pointer: coarse) {
  .ui-fmc__clear { height: 36px; }
  .ui-fmc__chip { height: 32px; }
  .ui-fmc__chip-x { width: 26px; height: 26px; }
  /* 6px more above the chips, so a ×'s 48px target stays clear of Clear all's above it */
  .ui-fmc__chips:not([data-empty]) { padding-top: 6px; }
  /* 48px rows: a full touch target each, since the groups and options sit right against each other */
  .ui-fmc__group-head { height: 48px; }
  .ui-fmc__option { height: 48px; }
  .ui-fmc__box { width: 18px; height: 18px; border-radius: 5px; }
  .ui-fmc__box svg { width: 14px; height: 14px; }
  .ui-fmc__hints { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-fmc *, .ui-fmc *::before, .ui-fmc *::after { animation: none !important; transition: none !important; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-fmc {
  --ui-fmc-card: #1c1c1e;
  --ui-fmc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-fmc-strong: var(--sb-main, #ffffff);
  --ui-fmc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-fmc-muted: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-fmc-faint: var(--sb-placeholder, rgba(254, 254, 254, 0.3));
  --ui-fmc-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-fmc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-fmc-fill: rgba(255, 255, 255, 0.08);
  --ui-fmc-fill-strong: rgba(255, 255, 255, 0.13);
  --ui-fmc-wash: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-fmc-box-ring: var(--sb-border-strong, rgba(255, 255, 255, 0.28));
  --ui-fmc-accent: var(--sb-blue, #50b2fd);
  --ui-fmc-check: #ffffff;
  --ui-fmc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
  --ui-fmc-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
}
</style>
