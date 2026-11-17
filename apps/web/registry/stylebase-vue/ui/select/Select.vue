<script lang="ts">
import type { Component } from "vue"

export type SelectOption = {
  value: string
  label: string
  /** A quiet second line under the label */
  description?: string
  /** A 16px icon component before the label, e.g. from @lucide/vue or a small inline-SVG component */
  icon?: Component
  disabled?: boolean
}
</script>

<script setup lang="ts">
/*
 * Select – a single self-contained component, clean style.
 * Pick one option from a list: a field in the Text Field's look that opens a list under it (or above, when there is
 * no room), options with an icon and a quiet second line, a check on the chosen one and a soft highlight that glides
 * to where the pointer or the arrow keys are. Typing a letter jumps to the option. The list sits in the top layer,
 * so a card's overflow never cuts it. The styles are in the <style> block below, so no extra files are needed.
 */
import { computed, ref, useId, watch, type VNode } from "vue"

const props = withDefaults(
  defineProps<{
    options: SelectOption[]
    /** The chosen value – bind it with v-model; null shows the placeholder */
    modelValue?: string | null
    /** Starting value when unbound */
    defaultValue?: string | null
    /** Shown while nothing is chosen */
    placeholder?: string
    /** Shown above the field and tied to it – or the #label slot */
    label?: string
    /** A quiet line under the field – the error takes its place while there is one */
    hint?: string
    /** Marks the field invalid and shows this under it, in place of the hint */
    error?: string | boolean
    /** "Optional" next to the label */
    optional?: boolean
    /** sm 28 · md 32 · lg 36 high */
    size?: "sm" | "md" | "lg"
    disabled?: boolean
    /** Sends the value with a form, through a hidden input */
    name?: string
    required?: boolean
    id?: string
    ariaLabel?: string
  }>(),
  {
    modelValue: undefined,
    defaultValue: null,
    placeholder: "Choose…",
    label: undefined,
    hint: undefined,
    error: undefined,
    size: "md",
    name: undefined,
    id: undefined,
    ariaLabel: undefined,
  }
)

const emit = defineEmits<{
  "update:modelValue": [value: string]
  change: [value: string, option: SelectOption]
}>()

const slots = defineSlots<{ label?: () => VNode[] }>()

const autoId = useId()
const triggerId = computed(() => props.id ?? `${autoId}-trigger`)
const listId = `${autoId}-list`
const labelId = `${autoId}-label`
const messageId = `${autoId}-message`
const optionId = (i: number) => `${autoId}-option-${i}`

const own = ref<string | null>(props.defaultValue)
const value = computed(() =>
  props.modelValue !== undefined ? props.modelValue : own.value
)
const chosen = computed(
  () => props.options.find((o) => o.value === value.value) ?? null
)

const open = ref(false)
const active = ref(-1)
const place = ref<{
  top: number
  left: number
  width: number
  maxHeight: number
  up: boolean
} | null>(null)
const glow = ref<{ top: number; height: number } | null>(null)

const trigger = ref<HTMLButtonElement | null>(null)
const list = ref<HTMLDivElement | null>(null)
const typed = { text: "", at: 0 }

const hasLabel = () => props.label != null || Boolean(slots.label)
/** Text – not true, false, null or an empty string */
const shows = (v: unknown) => v != null && typeof v !== "boolean" && v !== ""
const invalid = computed(() => Boolean(props.error))
const message = computed(() =>
  shows(props.error) ? props.error : shows(props.hint) ? props.hint : null
)
const scale = computed(() =>
  SIZES.includes(props.size) ? props.size : "md"
)
const enabled = (i: number) =>
  i >= 0 && i < props.options.length && !props.options[i].disabled

const first = () => props.options.findIndex((o) => !o.disabled)
const last = () => {
  for (let i = props.options.length - 1; i >= 0; i--)
    if (!props.options[i].disabled) return i
  return -1
}
const step = (from: number, dir: 1 | -1) => {
  for (let i = from + dir; i >= 0 && i < props.options.length; i += dir)
    if (!props.options[i].disabled) return i
  return from
}

function show(at?: number) {
  if (props.disabled || !props.options.length) return
  const chosenAt = props.options.findIndex((o) => o.value === value.value)
  active.value = at ?? (enabled(chosenAt) ? chosenAt : first())
  open.value = true
}
function hide(focusBack = true) {
  open.value = false
  glow.value = null
  place.value = null
  if (focusBack) trigger.value?.focus({ preventScroll: true })
}
function pick(i: number) {
  if (!enabled(i)) return
  const o = props.options[i]
  if (props.modelValue === undefined) own.value = o.value
  if (o.value !== value.value) {
    emit("update:modelValue", o.value)
    emit("change", o.value, o)
  }
  hide()
}

// Where the list goes: under the field, or above it when there is more room there; as wide as the field
function measure() {
  const t = trigger.value
  if (!t) return
  const r = t.getBoundingClientRect()
  const gap = 4
  const edge = 8
  const below = window.innerHeight - r.bottom - gap - edge
  const above = r.top - gap - edge
  const want = Math.min(list.value?.scrollHeight ?? 280, 288)
  const up = below < Math.min(want, 160) && above > below
  const width = Math.max(r.width, 180)
  const left = Math.min(
    Math.max(edge, r.left),
    window.innerWidth - width - edge
  )
  place.value = {
    top: up ? r.top - gap : r.bottom + gap,
    left,
    width,
    maxHeight: Math.max(120, Math.min(288, up ? above : below)),
    up,
  }
}

const px = (n: number | undefined) => (n === undefined ? undefined : `${n}px`)
const listStyle = () => {
  const p = place.value
  if (!p) return undefined
  return {
    top: px(p.up ? undefined : p.top),
    bottom: px(p.up ? window.innerHeight - p.top : undefined),
    left: px(p.left),
    width: px(p.width),
    maxHeight: px(p.maxHeight),
  }
}

watch(
  open,
  (isOpen, _, onCleanup) => {
    if (!isOpen) return
    const el = list.value
    // The top layer, so no overflow cuts it and no z-index fights it
    if (el && "showPopover" in el && !el.matches(":popover-open"))
      el.showPopover()
    measure()
    const update = () => measure()
    // A press anywhere else closes it, without taking the focus back
    const down = (e: PointerEvent) => {
      const target = e.target as Node
      if (trigger.value?.contains(target) || list.value?.contains(target)) return
      hide(false)
    }
    window.addEventListener("resize", update)
    window.addEventListener("scroll", update, true)
    document.addEventListener("pointerdown", down, true)
    onCleanup(() => {
      window.removeEventListener("resize", update)
      window.removeEventListener("scroll", update, true)
      document.removeEventListener("pointerdown", down, true)
      if (el && "hidePopover" in el && el.matches(":popover-open"))
        el.hidePopover()
    })
  },
  { flush: "post" }
)

// The highlight glides to the active option, and the list scrolls it into view
watch(
  [active, open, place],
  () => {
    if (!open.value || active.value < 0) return
    const row = list.value?.querySelector<HTMLElement>(
      `[data-index="${active.value}"]`
    )
    if (!row) return
    glow.value = { top: row.offsetTop, height: row.offsetHeight }
    row.scrollIntoView({ block: "nearest" })
  },
  { flush: "post" }
)

// Typing letters jumps to the next option that starts with them, like a native select
function typeahead(key: string) {
  const now = Date.now()
  typed.text = now - typed.at > 700 ? key : typed.text + key
  typed.at = now
  const q = typed.text.toLowerCase()
  const n = props.options.length
  const start = open.value
    ? active.value
    : props.options.findIndex((o) => o.value === value.value)
  const order = [...props.options.keys()].map(
    (k) => (k + start + (q.length === 1 ? 1 : 0) + n) % n
  )
  const hit = order.find(
    (i) => enabled(i) && props.options[i].label.toLowerCase().startsWith(q)
  )
  if (hit === undefined) return
  if (open.value) active.value = hit
  else pick(hit)
}

function onKeydown(e: KeyboardEvent) {
  if (props.disabled) return
  const typing = e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey
  if (!open.value) {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault()
      show()
    } else if (typing) typeahead(e.key)
    return
  }
  switch (e.key) {
    case "ArrowDown":
      e.preventDefault()
      active.value = step(active.value, 1)
      break
    case "ArrowUp":
      e.preventDefault()
      active.value = step(active.value, -1)
      break
    case "Home":
    case "PageUp":
      e.preventDefault()
      active.value = first()
      break
    case "End":
    case "PageDown":
      e.preventDefault()
      active.value = last()
      break
    case "Enter":
    case " ":
      e.preventDefault()
      if (e.key === " " && Date.now() - typed.at < 700) typeahead(" ")
      else pick(active.value)
      break
    case "Escape":
      e.preventDefault()
      hide()
      break
    case "Tab":
      hide(false)
      break
    default:
      if (typing) typeahead(e.key)
  }
}

function hover(i: number) {
  if (!props.options[i].disabled && i !== active.value) active.value = i
}

const SIZES: string[] = ["sm", "md", "lg"]

defineExpose({
  /** The field's button – focus it after a validation error */
  trigger,
  focus: (options?: FocusOptions) => trigger.value?.focus(options),
})
</script>

<template>
  <div
    class="ui-selc"
    :data-size="scale"
    :data-open="open || undefined"
    :data-invalid="invalid || undefined"
    :data-disabled="disabled || undefined"
  >
    <div v-if="hasLabel()" class="ui-selc__head">
      <label :id="labelId" class="ui-selc__label" :for="triggerId"><slot name="label">{{ label }}</slot></label>
      <span v-if="optional" class="ui-selc__optional">Optional</span>
    </div>
    <button
      :id="triggerId"
      ref="trigger"
      type="button"
      class="ui-selc__trigger"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-activedescendant="open && active >= 0 ? optionId(active) : undefined"
      :aria-label="ariaLabel"
      :aria-labelledby="ariaLabel ? undefined : hasLabel() ? `${labelId} ${triggerId}` : undefined"
      :aria-describedby="message ? messageId : undefined"
      :aria-invalid="invalid || undefined"
      :aria-required="required || undefined"
      :disabled="disabled"
      @click="open ? hide() : show()"
      @keydown="onKeydown"
    >
      <span v-if="chosen?.icon" class="ui-selc__icon" aria-hidden="true"><component :is="chosen.icon" /></span>
      <span class="ui-selc__value" :data-empty="chosen ? undefined : ''" :title="chosen?.label">{{ chosen ? chosen.label : placeholder }}</span>
      <span class="ui-selc__chevron" aria-hidden="true">
        <!-- Icons: Hugeicons Free (MIT) -->
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </span>
    </button>
    <input v-if="name" type="hidden" :name="name" :value="value ?? ''" />
    <div
      v-if="open"
      :id="listId"
      ref="list"
      class="ui-selc__list"
      role="listbox"
      :aria-labelledby="hasLabel() ? labelId : undefined"
      :aria-label="hasLabel() ? undefined : (ariaLabel ?? placeholder)"
      popover="manual"
      :data-up="place?.up || undefined"
      :style="listStyle()"
      @pointerleave="active = -1"
    >
      <span v-if="glow" class="ui-selc__glow" aria-hidden="true" :style="{ transform: `translateY(${glow.top}px)`, height: `${glow.height}px` }" />
      <div
        v-for="(o, i) in options"
        :id="optionId(i)"
        :key="o.value"
        class="ui-selc__option"
        role="option"
        :data-index="i"
        :aria-selected="o.value === value"
        :aria-disabled="o.disabled || undefined"
        :data-active="i === active || undefined"
        @pointermove="hover(i)"
        @pointerdown.prevent
        @click="pick(i)"
      >
        <span v-if="o.icon" class="ui-selc__icon" aria-hidden="true"><component :is="o.icon" /></span>
        <span class="ui-selc__text">
          <span class="ui-selc__option-label">{{ o.label }}</span>
          <span v-if="o.description" class="ui-selc__option-hint">{{ o.description }}</span>
        </span>
        <span class="ui-selc__check" aria-hidden="true">
          <svg v-if="o.value === value" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path class="ui-selc__tick" d="M5 12.5 9.5 17 19 7" pathLength="1" />
          </svg>
        </span>
      </div>
    </div>
    <p v-if="message" :id="messageId" :key="shows(error) ? 'error' : 'hint'" class="ui-selc__message" :aria-live="shows(error) ? 'polite' : undefined">{{ message }}</p>
  </div>
</template>

<style>
/* Colors and motion as variables – override them on .ui-selc (see Theming in the docs) */
.ui-selc {
  --ui-selc-title: var(--sb-ink, rgba(0, 0, 0, 0.88));
  --ui-selc-ink: var(--sb-ink, rgba(0, 0, 0, 0.88));
  --ui-selc-subtle: var(--sb-muted, rgba(0, 0, 0, 0.45));
  --ui-selc-faint: var(--sb-placeholder, rgba(0, 0, 0, 0.3));
  --ui-selc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-selc-surface: var(--sb-surface, #ffffff);
  --ui-selc-menu: var(--sb-surface, #ffffff);
  --ui-selc-glow: rgba(0, 0, 0, 0.045);
  --ui-selc-readonly: rgba(0, 0, 0, 0.02);
  --ui-selc-shadow: 0 0 0 0.5px var(--sb-border, rgba(0, 0, 0, 0.08)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-selc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.13)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-selc-shadow-open: 0 0 0 1px var(--sb-border-strong, rgba(0, 0, 0, 0.28)), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-selc-shadow-menu: 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 8px 24px -6px rgba(0, 0, 0, 0.14), 0 2px 6px -2px rgba(0, 0, 0, 0.06);
  --ui-selc-danger: var(--sb-danger, #c4320a);
  --ui-selc-danger-edge: color-mix(in srgb, var(--sb-red, #f04438) 55%, transparent);
  --ui-selc-focus: var(--sb-focus, rgba(0, 96, 226, 0.7));
  --ui-selc-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --h: 32px;
  --px: 10px;
  --fs: 13px;
  --radius: var(--sb-radius, 7px);

  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-selc-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-selc[data-size="sm"] { --h: 28px; --px: 8px; --radius: calc(var(--sb-radius, 7px) - 1px); }
.ui-selc[data-size="lg"] { --h: 36px; --px: 12px; --fs: 14px; --radius: calc(var(--sb-radius, 7px) + 1px); }
/* Touch screens: a comfortable tap height and 16px text */
@media (pointer: coarse) {
  .ui-selc { --fs: 16px; }
  .ui-selc[data-size="sm"] { --h: 34px; }
  .ui-selc[data-size="md"] { --h: 38px; }
  .ui-selc[data-size="lg"] { --h: 40px; }
}

.ui-selc__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.ui-selc__label { min-width: 0; font-weight: 500; color: var(--ui-selc-title); overflow-wrap: anywhere; cursor: default; }
.ui-selc__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-selc-subtle); }

/* The field: the Text Field's look – white, a hairline edge that firms up on hover and while open */
.ui-selc__trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  width: 100%;
  height: var(--h);
  min-width: 0;
  margin: 0;
  padding: 0 calc(var(--px) - 2px) 0 var(--px);
  border: 0;
  border-radius: var(--radius);
  background: var(--ui-selc-surface);
  box-shadow: var(--ui-selc-shadow);
  font: inherit;
  font-size: var(--fs);
  color: var(--ui-selc-ink);
  text-align: start;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: box-shadow 140ms ease, background-color 140ms ease;
}
.ui-selc__trigger:hover { box-shadow: var(--ui-selc-shadow-hover); }
.ui-selc[data-open] .ui-selc__trigger { box-shadow: var(--ui-selc-shadow-open); }
.ui-selc__trigger:focus-visible { outline: 2px solid var(--ui-selc-focus); outline-offset: 2px; }
.ui-selc[data-invalid] .ui-selc__trigger { box-shadow: 0 0 0 1px var(--ui-selc-danger-edge), 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
.ui-selc__trigger:disabled { background: var(--ui-selc-readonly); box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06); cursor: not-allowed; }
.ui-selc[data-disabled] { opacity: 0.55; }

.ui-selc__value { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-selc__value[data-empty] { color: var(--ui-selc-faint); }
.ui-selc__icon { display: grid; flex: none; place-items: center; width: 16px; height: 16px; color: var(--ui-selc-icon); }
.ui-selc__icon > svg, .ui-selc__icon > img { display: block; width: 16px; height: 16px; }
.ui-selc__chevron { display: grid; flex: none; place-items: center; width: 16px; height: 16px; color: var(--ui-selc-icon); transition: transform 240ms var(--ui-selc-ease); }
.ui-selc[data-open] .ui-selc__chevron { transform: rotate(180deg); }

/* The list: a white card in the top layer, at the field's edge */
.ui-selc__list {
  position: fixed;
  inset: auto;
  z-index: 1000;
  box-sizing: border-box;
  margin: 0;
  padding: 4px;
  border: 0;
  border-radius: 10px;
  background: var(--ui-selc-menu);
  box-shadow: var(--ui-selc-shadow-menu);
  color: var(--ui-selc-ink);
  font: inherit;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  transform-origin: top center;
  animation: ui-selc-in 200ms var(--ui-selc-ease) both;
}
.ui-selc__list[data-up] { transform-origin: bottom center; }
.ui-selc__list::backdrop { display: none; }

/* One soft highlight that glides between the rows */
.ui-selc__glow {
  position: absolute;
  top: 0;
  left: 4px;
  right: 4px;
  border-radius: 6px;
  background: var(--ui-selc-glow);
  pointer-events: none;
  transition: transform 180ms var(--ui-selc-ease), height 180ms var(--ui-selc-ease);
}

.ui-selc__option {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 6px 8px;
  box-sizing: border-box;
  border-radius: 6px;
  font-size: 13px;
  line-height: 20px;
  cursor: pointer;
  user-select: none;
}
.ui-selc__option[aria-disabled] { color: var(--ui-selc-faint); cursor: default; }
.ui-selc__option[aria-disabled] .ui-selc__icon { opacity: 0.5; }
.ui-selc__text { display: grid; flex: 1; min-width: 0; }
.ui-selc__option-label { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-selc__option[aria-selected="true"] .ui-selc__option-label { font-weight: 500; }
.ui-selc__option-hint { overflow: hidden; font-size: 12px; line-height: 16px; white-space: nowrap; text-overflow: ellipsis; color: var(--ui-selc-subtle); }
.ui-selc__check { display: grid; flex: none; place-items: center; width: 16px; height: 16px; color: var(--ui-selc-ink); }
.ui-selc__tick { stroke-dasharray: 1; animation: ui-selc-draw 280ms 40ms var(--ui-selc-ease) both; }
@media (pointer: coarse) {
  .ui-selc__option { min-height: 40px; font-size: 15px; }
}

.ui-selc__message { margin: 0; font-size: 12px; line-height: 16px; color: var(--ui-selc-subtle); overflow-wrap: anywhere; animation: ui-selc-message 260ms var(--ui-selc-ease); }
.ui-selc[data-invalid] .ui-selc__message { color: var(--ui-selc-danger); }

@keyframes ui-selc-in {
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
}
.ui-selc__list[data-up] { animation-name: ui-selc-in-up; }
@keyframes ui-selc-in-up {
  from { opacity: 0; transform: translateY(4px) scale(0.98); }
}
@keyframes ui-selc-draw {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
}
@keyframes ui-selc-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-selc *, .ui-selc__list { animation-duration: 1ms !important; }
  .ui-selc__glow, .ui-selc__chevron, .ui-selc__trigger { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-selc {
  --ui-selc-title: var(--sb-ink, rgba(255, 255, 255, 0.92));
  --ui-selc-ink: var(--sb-ink, rgba(255, 255, 255, 0.9));
  --ui-selc-subtle: var(--sb-muted, rgba(255, 255, 255, 0.46));
  --ui-selc-faint: var(--sb-placeholder, rgba(255, 255, 255, 0.3));
  --ui-selc-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-selc-surface: var(--sb-surface, #1c1c1e);
  --ui-selc-menu: var(--sb-surface, #1f1f22);
  --ui-selc-glow: rgba(255, 255, 255, 0.07);
  --ui-selc-readonly: rgba(255, 255, 255, 0.03);
  --ui-selc-shadow: 0 0 0 0.5px var(--sb-border, rgba(255, 255, 255, 0.14)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-selc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.2)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-selc-shadow-open: 0 0 0 1px var(--sb-border-strong, rgba(255, 255, 255, 0.3)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-selc-shadow-menu: 0 0 0 0.5px rgba(255, 255, 255, 0.12), 0 12px 32px -8px rgba(0, 0, 0, 0.6);
  --ui-selc-danger: var(--sb-danger, #ff8a7a);
  --ui-selc-danger-edge: color-mix(in srgb, var(--sb-red, #ff6b5f) 50%, transparent);
  --ui-selc-focus: var(--sb-focus, rgba(77, 141, 255, 0.8));
}
</style>
