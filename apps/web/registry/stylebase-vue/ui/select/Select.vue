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
import { computed, nextTick, ref, useId, watch, type VNode } from "vue"
import {
  Select as SdkSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@ui-sdk/vue/select"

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
const own = ref<string | null>(props.defaultValue)
const value = computed(() =>
  props.modelValue !== undefined ? props.modelValue : own.value
)
const chosen = computed(
  () => props.options.find((o) => o.value === value.value) ?? null
)
const open = ref(false)
const active = ref<string | null>(null)
type Place = {
  top: number
  left: number
  width: number
  maxHeight: number
  up: boolean
}
const place = ref<Place | null>(null)
const glow = ref<{ top: number; height: number } | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const list = ref<HTMLDivElement | null>(null)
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
// UI SDK opens, closes, moves the highlight (focus stays on the field), types ahead and chooses.
function change(next: string | null) {
  const o = props.options.find((x) => x.value === next)
  if (!o || o.disabled) return
  if (props.modelValue === undefined) own.value = o.value
  if (o.value !== value.value) {
    emit("update:modelValue", o.value)
    emit("change", o.value, o)
  }
}
// Where the list goes: under the field, or above it when there is more room there; as wide as the field
function measure(): Place | null {
  const t = trigger.value
  if (!t) return null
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
  return {
    top: up ? r.top - gap : r.bottom + gap,
    left,
    width,
    maxHeight: Math.max(120, Math.min(288, up ? above : below)),
    up,
  }
}
// The list lands on the spot measure() picks: UI SDK places it against this point
const at = {
  getBoundingClientRect: () => {
    const p = measure()
    return p ? new DOMRect(p.left, p.top, 0, 0) : new DOMRect()
  },
}
const px = (n: number) => `${n}px`
const setTrigger = (own: unknown) => (el: unknown) => {
  trigger.value = el as HTMLButtonElement | null
  if (typeof own === "function") own(el)
}
const setList = (own: unknown) => (el: unknown) => {
  list.value = el as HTMLDivElement | null
  if (typeof own === "function") own(el)
}
watch(
  open,
  (isOpen, _, onCleanup) => {
    if (!isOpen) return
    const update = () => (place.value = measure())
    update()
    window.addEventListener("resize", update)
    window.addEventListener("scroll", update, true)
    onCleanup(() => {
      window.removeEventListener("resize", update)
      window.removeEventListener("scroll", update, true)
      place.value = null
      glow.value = null
    })
  },
  { flush: "post" }
)
// Until UI SDK highlights one (a touch open highlights none), the chosen option shows as active, else the first
const shown = computed(
  () =>
    active.value ??
    (chosen.value && !chosen.value.disabled
      ? chosen.value.value
      : (props.options.find((o) => !o.disabled)?.value ?? null))
)
// The highlight glides to the active option, and the list scrolls it into view
watch(
  [shown, open, place],
  () => {
    if (!open.value || shown.value == null) return
    const i = props.options.findIndex((o) => o.value === shown.value)
    // After UI SDK's parts have rendered too, so the list has its height
    void nextTick(() => {
      const row = list.value?.querySelector<HTMLElement>(`[data-index="${i}"]`)
      if (!row || !open.value) return
      glow.value = { top: row.offsetTop, height: row.offsetHeight }
      row.scrollIntoView({ block: "nearest" })
    })
  },
  { flush: "post" }
)
// Closed, Home and End do nothing, as before
function triggerKeydown(e: KeyboardEvent, own: unknown) {
  if (!open.value && (e.key === "Home" || e.key === "End")) return
  if (typeof own === "function") own(e)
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
    <SdkSelect
      :value="value"
      :open="open"
      :disabled="disabled"
      :loop="false"
      :modal="false"
      virtual-focus
      @value-change="change"
      @open-change="(next: boolean) => (open = next && options.length > 0)"
      @highlight="(next: string | null) => (active = next)"
    >
      <SelectTrigger>
        <template #render="{ props: part }">
          <button
            v-bind="{
              ...part,
              onKeydown: (e: KeyboardEvent) => triggerKeydown(e, part.onKeydown),
            }"
            :id="triggerId"
            :ref="setTrigger(part.ref)"
            type="button"
            class="ui-selc__trigger"
            :aria-controls="listId"
            :aria-label="ariaLabel"
            :aria-labelledby="ariaLabel ? undefined : hasLabel() ? `${labelId} ${triggerId}` : undefined"
            :aria-describedby="message ? messageId : undefined"
            :aria-invalid="invalid || undefined"
            :aria-required="required || undefined"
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
        </template>
      </SelectTrigger>
      <input v-if="name" type="hidden" :name="name" :value="value ?? ''" />
      <SelectContent :anchor="at" :side="place?.up ? 'top' : 'bottom'" align="start" :side-offset="0" :align-offset="0">
        <template #render="{ props: part }">
          <div
            v-bind="part"
            :id="listId"
            :ref="setList(part.ref)"
            class="ui-selc__list"
            :aria-labelledby="hasLabel() ? labelId : undefined"
            :aria-label="hasLabel() ? undefined : (ariaLabel ?? placeholder)"
            :data-up="place?.up || undefined"
            :style="[part.style as any, place ? { width: px(place.width), maxHeight: px(place.maxHeight) } : undefined]"
          >
            <span v-if="glow" class="ui-selc__glow" aria-hidden="true" :style="{ transform: `translateY(${glow.top}px)`, height: `${glow.height}px` }" />
            <SelectItem v-for="(o, i) in options" :key="o.value" :value="o.value" :label="o.label" :disabled="o.disabled">
              <template #render="{ props: row }">
                <div v-bind="row" class="ui-selc__option" :data-index="i" :data-active="o.value === shown || undefined">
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
              </template>
            </SelectItem>
          </div>
        </template>
      </SelectContent>
    </SdkSelect>
    <p v-if="message" :id="messageId" :key="shows(error) ? 'error' : 'hint'" class="ui-selc__message" :aria-live="shows(error) ? 'polite' : undefined">{{ message }}</p>
  </div>
</template>

<style>
/* Colors and motion as variables – override them on .ui-selc (see Theming in the docs) */
.ui-selc {
  --ui-selc-title: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-selc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-selc-subtle: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-selc-faint: var(--sb-placeholder, rgba(2, 2, 2, 0.3));
  --ui-selc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-selc-surface: var(--sb-surface, #fefefe);
  --ui-selc-menu: var(--sb-surface, #fefefe);
  --ui-selc-glow: rgba(0, 0, 0, 0.045);
  --ui-selc-readonly: rgba(0, 0, 0, 0.02);
  --ui-selc-shadow: 0 0 0 0.5px var(--sb-border, rgba(2, 2, 2, 0.08)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-selc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(1, 1, 1, 0.13)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-selc-shadow-open: 0 0 0 1px var(--sb-border-strong, rgba(0, 0, 0, 0.28)), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-selc-shadow-menu: 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 8px 24px -6px rgba(0, 0, 0, 0.14), 0 2px 6px -2px rgba(0, 0, 0, 0.06);
  --ui-selc-danger: var(--sb-danger, #c5300b);
  --ui-selc-danger-edge: color-mix(in srgb, var(--sb-red, #ef4636) 55%, transparent);
  --ui-selc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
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
  /* 48px rows: a full touch target each, since the options sit right against each other */
  .ui-selc__option { min-height: 48px; font-size: 15px; }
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
  --ui-selc-title: var(--sb-main, rgba(255, 255, 255, 0.92));
  --ui-selc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-selc-subtle: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-selc-faint: var(--sb-placeholder, rgba(254, 254, 254, 0.3));
  --ui-selc-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-selc-surface: var(--sb-surface, #1e1e20);
  --ui-selc-menu: var(--sb-surface, #1f1f22);
  --ui-selc-glow: rgba(255, 255, 255, 0.07);
  --ui-selc-readonly: rgba(255, 255, 255, 0.03);
  --ui-selc-shadow: 0 0 0 0.5px var(--sb-border, rgba(254, 254, 254, 0.14)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-selc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(253, 253, 253, 0.2)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-selc-shadow-open: 0 0 0 1px var(--sb-border-strong, rgba(255, 255, 255, 0.3)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-selc-shadow-menu: 0 0 0 0.5px rgba(255, 255, 255, 0.12), 0 12px 32px -8px rgba(0, 0, 0, 0.6);
  --ui-selc-danger: var(--sb-danger, #fd8b78);
  --ui-selc-danger-edge: color-mix(in srgb, var(--sb-red, #fe6a60) 50%, transparent);
  --ui-selc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
</style>
