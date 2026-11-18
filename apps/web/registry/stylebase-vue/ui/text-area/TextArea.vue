<script setup lang="ts">
/*
 * Text Area – a single self-contained component, clean style.
 * The multi-line twin of the Text Field: a label, a hint the error takes the place of, a character count, a box that
 * grows with the text between minRows and maxRows (then scrolls), an optional button that gives it more room and
 * ⌘/Ctrl+Enter to send. White with a hairline shadow; focus only firms up the edge – no ring.
 * Bind it with v-model, or leave it unbound and set defaultValue.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useId,
  watch,
  type VNode,
} from "vue"
import { Toggle } from "@ui-sdk/vue/toggle"

defineOptions({ inheritAttrs: false })

/** UI SDK's props for a part without its data-* attributes, which Stylebase doesn't use */
const bare = (part: Record<string, any>) =>
  Object.fromEntries(Object.entries(part).filter(([key]) => !key.startsWith("data-")))

const props = withDefaults(
  defineProps<{
    /** The text – bind it with v-model */
    modelValue?: string | null
    /** Starting text when unbound */
    defaultValue?: string
    /** Shown above the field and tied to it – or the #label slot */
    label?: string
    /** A quiet line under the field – the error takes its place while there is one */
    hint?: string
    /** Marks the field invalid and shows this under it, in place of the hint */
    error?: string | boolean
    /** "Optional" next to the label */
    optional?: boolean
    /** Shows "120/2000" under the field; needs maxlength */
    counter?: boolean
    /** Height when empty, in lines */
    minRows?: number
    /** It grows with the text up to this many lines, then scrolls */
    maxRows?: number
    /** A small button in the corner that gives the field more room (expandedRows) and back */
    expandable?: boolean
    /** Lines while expanded */
    expandedRows?: number
    /** Controls the expanded state from outside – bind it with v-model:expanded */
    expanded?: boolean
    /** ⌘/Ctrl+Enter – e.g. save or send without leaving the keyboard. Listen with @submit-shortcut */
    onSubmitShortcut?: (value: string) => void
    /** Extra class on the textarea itself; class goes on the wrapper */
    inputClass?: string
    id?: string
    disabled?: boolean
    readonly?: boolean
    maxlength?: number | string
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    label: undefined,
    hint: undefined,
    error: undefined,
    minRows: 3,
    maxRows: 10,
    expandedRows: 16,
    expanded: undefined,
    onSubmitShortcut: undefined,
    inputClass: undefined,
    id: undefined,
    maxlength: undefined,
  }
)

const emit = defineEmits<{
  "update:modelValue": [value: string]
  "update:expanded": [expanded: boolean]
}>()

const slots = defineSlots<{ label?: () => VNode[] }>()

const attrs = useAttrs()
const autoId = useId()
const inputId = computed(() => props.id ?? `${autoId}-input`)
const messageId = `${autoId}-message`
const counterId = `${autoId}-count`
const area = ref<HTMLTextAreaElement | null>(null)

const controlled = () => props.modelValue != null
// The current text, for the count and the height – follows v-model when bound, the field itself otherwise
const own = ref(String(props.defaultValue ?? ""))
const text = computed(() => (controlled() ? String(props.modelValue) : own.value))

const ownExpanded = ref(false)
const expanded = computed(
  () => props.expandable && (props.expanded ?? ownExpanded.value)
)
// The height glides only when the room changes on purpose – never while typing
const gliding = ref(false)
let glideTimer = 0

const hasLabel = () => props.label != null || Boolean(slots.label)
/** Text – not true, false, null or an empty string */
const shows = (v: unknown) => v != null && typeof v !== "boolean" && v !== ""
const invalid = computed(
  () =>
    Boolean(props.error) ||
    attrs["aria-invalid"] === true ||
    attrs["aria-invalid"] === "true"
)
const message = computed(() =>
  shows(props.error) ? props.error : shows(props.hint) ? props.hint : null
)
const max = computed(() =>
  props.maxlength == null || props.maxlength === ""
    ? undefined
    : Number(props.maxlength)
)
const showCount = computed(
  () => props.counter && typeof max.value === "number" && !isNaN(max.value)
)
const fallbackName = () =>
  !hasLabel() &&
  !attrs["aria-label"] &&
  !attrs["aria-labelledby"] &&
  typeof attrs.placeholder === "string"
    ? attrs.placeholder
    : undefined
const describedBy = () =>
  [
    attrs["aria-describedby"],
    message.value ? messageId : null,
    showCount.value ? counterId : null,
  ]
    .filter(Boolean)
    .join(" ") || undefined

/** Everything else – name, placeholder, required, @input… – goes to the textarea */
function inputAttrs() {
  const rest: Record<string, unknown> = { ...attrs }
  for (const key of ["class", "style", "aria-describedby", "aria-label", "dir"])
    delete rest[key]
  // Bound, its default text follows the value too, so form.reset() leaves it as the model says.
  // Unbound, the textarea keeps its own text and starts from defaultValue, like a plain one.
  if (controlled()) rest.value = rest.defaultValue = text.value
  else rest.defaultValue = props.defaultValue
  return rest
}

// Fits the height to the text: at least minRows (expandedRows while expanded), at most maxRows, then it scrolls
function fit() {
  const el = area.value
  if (!el) return
  const cs = getComputedStyle(el)
  const line = parseFloat(cs.lineHeight) || 20
  const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
  const { minRows, maxRows, expandedRows } = props
  const min =
    (expanded.value ? Math.max(expandedRows, minRows) : minRows) * line + pad
  const max =
    (expanded.value
      ? Math.max(expandedRows, maxRows)
      : Math.max(maxRows, minRows)) *
      line +
    pad
  const before = el.style.height
  el.style.height = "auto"
  const needed = el.scrollHeight
  const next = Math.min(Math.max(needed, min), max)
  // Back to the old height and a read, so a glide starts from there and not from "auto"
  el.style.height = before
  void el.offsetHeight
  el.style.height = `${next}px`
  el.style.overflowY = needed > max + 1 ? "auto" : "hidden"
}

watch(
  [text, expanded, () => props.minRows, () => props.maxRows, () => props.expandedRows],
  fit,
  { flush: "post" }
)

// A narrower or wider field wraps differently – measure again. A new text size (a touch screen, a zoom) changes the
// line height too. An unbound field follows form.reset(), so the count and the height don't keep the old text.
let ro: ResizeObserver | undefined
let form: HTMLFormElement | null = null
const mq = window.matchMedia("(pointer: coarse)")
const onReset = () =>
  window.setTimeout(() => (own.value = area.value?.value ?? ""))
onMounted(() => {
  fit()
  const el = area.value
  if (!el) return
  let width = el.clientWidth
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return
      width = el.clientWidth
      fit()
    })
    ro.observe(el)
  }
  mq.addEventListener("change", fit)
  form = el.form
  form?.addEventListener("reset", onReset)
})
onBeforeUnmount(() => {
  ro?.disconnect()
  mq.removeEventListener("change", fit)
  form?.removeEventListener("reset", onReset)
  window.clearTimeout(glideTimer)
})

function onInput(event: Event) {
  const value = (event.target as HTMLTextAreaElement).value
  if (!controlled()) own.value = value
  emit("update:modelValue", value)
  // Bound with v-model, the field shows what the model says – also when the parent keeps it as it was
  if (controlled())
    nextTick(() => {
      const el = area.value
      if (el && controlled() && el.value !== String(props.modelValue))
        el.value = String(props.modelValue)
    })
}

function onKeydown(e: KeyboardEvent) {
  if (
    props.onSubmitShortcut &&
    e.key === "Enter" &&
    (e.metaKey || e.ctrlKey) &&
    !e.isComposing
  ) {
    e.preventDefault()
    props.onSubmitShortcut((e.currentTarget as HTMLTextAreaElement).value)
  }
}

function toggle() {
  const next = !expanded.value
  gliding.value = true
  window.clearTimeout(glideTimer)
  glideTimer = window.setTimeout(() => (gliding.value = false), 320)
  if (props.expanded === undefined) ownExpanded.value = next
  emit("update:expanded", next)
}

defineExpose({
  /** The textarea element */
  textarea: area,
  focus: (options?: FocusOptions) => area.value?.focus(options),
})
</script>

<template>
  <div
    :class="['ui-tac', attrs.class]"
    :style="attrs.style as string"
    :data-invalid="invalid || undefined"
    :data-disabled="disabled || undefined"
    :data-readonly="readonly || undefined"
    :data-expandable="expandable || undefined"
  >
    <div v-if="hasLabel()" class="ui-tac__head">
      <label class="ui-tac__label" :for="inputId"><slot name="label">{{ label }}</slot></label>
      <span v-if="optional" class="ui-tac__optional">Optional</span>
    </div>
    <div class="ui-tac__box">
      <textarea
        v-bind="inputAttrs()"
        :id="inputId"
        ref="area"
        :class="['ui-tac__input', inputClass]"
        :rows="minRows"
        :disabled="disabled"
        :readonly="readonly"
        :maxlength="max"
        :dir="(attrs.dir as string | undefined) ?? 'auto'"
        :aria-label="(attrs['aria-label'] as string | undefined) ?? fallbackName()"
        :aria-invalid="invalid || undefined"
        :aria-describedby="describedBy()"
        :aria-keyshortcuts="onSubmitShortcut ? 'Meta+Enter Control+Enter' : (attrs['aria-keyshortcuts'] as string | undefined)"
        :data-gliding="gliding || undefined"
        @input="onInput"
        @keydown="onKeydown"
      />
      <!-- UI SDK's toggle keeps the pressed state -->
      <Toggle v-if="expandable && !disabled" :pressed="expanded" @pressed-change="toggle">
        <template #render="{ props: part }">
          <button
            v-bind="bare(part)"
            type="button"
            class="ui-tac__expand"
            :aria-label="expanded ? 'Less room' : 'More room'"
            :aria-controls="inputId"
          >
            <span :key="expanded ? 'less' : 'more'" class="ui-tac__swap">
              <!-- Icons: Hugeicons Free (MIT), drawn at 16px -->
              <svg v-if="expanded" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M14.5 5v4.5H19M14.5 9.5 20 4M9.5 19v-4.5H5M9.5 14.5 4 20" />
              </svg>
              <svg v-else viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M16.5 3h4.5v4.5M21 3l-6 6M7.5 21H3v-4.5M3 21l6-6" />
              </svg>
            </span>
          </button>
        </template>
      </Toggle>
    </div>
    <div v-if="message || showCount" class="ui-tac__foot">
      <!-- The error swaps in where the hint was, so the form below doesn't move -->
      <p :id="messageId" :key="shows(error) ? 'error' : 'hint'" class="ui-tac__message" dir="auto" :aria-live="shows(error) ? 'polite' : undefined">{{ message }}</p>
      <span
        v-if="showCount"
        :id="counterId"
        class="ui-tac__count"
        :data-full="text.length === max || undefined"
        :data-over="text.length > max! || undefined"
      >{{ text.length.toLocaleString() }}/{{ max!.toLocaleString() }}</span>
    </div>
  </div>
</template>

<style>
/* Colors and motion as variables – override them on .ui-tac (see Theming in the docs) */
.ui-tac {
  --ui-tac-title: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-tac-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-tac-muted: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-tac-subtle: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-tac-faint: var(--sb-placeholder, rgba(2, 2, 2, 0.3));
  --ui-tac-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-tac-surface: var(--sb-surface, #fefefe);
  --ui-tac-wash: rgba(0, 0, 0, 0.04);
  --ui-tac-readonly: rgba(0, 0, 0, 0.02);
  --ui-tac-shadow: 0 0 0 0.5px var(--sb-border, rgba(2, 2, 2, 0.08)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-tac-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(1, 1, 1, 0.13)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-tac-shadow-focus: 0 0 0 1px var(--sb-border-strong, rgba(0, 0, 0, 0.28)), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-tac-danger: var(--sb-danger, #c5300b);
  --ui-tac-danger-edge: color-mix(in srgb, var(--sb-red, #ef4636) 55%, transparent);
  --ui-tac-danger-edge-focus: rgba(229, 72, 77, 0.8);
  --ui-tac-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-tac-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --fs: 13px;
  --lh: 20px;

  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-tac-ink);
  -webkit-font-smoothing: antialiased;
}
/* Touch screens: 16px text, so iOS doesn't zoom in on focus */
@media (pointer: coarse) {
  .ui-tac { --fs: 16px; --lh: 24px; }
}

.ui-tac__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.ui-tac__label { min-width: 0; font-weight: 500; color: var(--ui-tac-title); overflow-wrap: anywhere; cursor: default; }
.ui-tac__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-tac-subtle); }

/* The box: white, a hairline shadow as its edge; hover and focus only make that edge firmer */
.ui-tac__box {
  position: relative;
  display: flex;
  min-width: 0;
  border-radius: var(--sb-radius, 8px);
  background: var(--ui-tac-surface);
  box-shadow: var(--ui-tac-shadow);
  cursor: text;
  transition: box-shadow 140ms ease, background-color 140ms ease;
}
.ui-tac__box:hover { box-shadow: var(--ui-tac-shadow-hover); }
.ui-tac__box:focus-within { box-shadow: var(--ui-tac-shadow-focus); }
.ui-tac[data-invalid] .ui-tac__box { box-shadow: 0 0 0 1px var(--ui-tac-danger-edge), 0 1px 2px 0 rgba(0, 0, 0, 0.05); animation: ui-tac-nudge 320ms var(--ui-tac-ease); }
.ui-tac[data-invalid] .ui-tac__box:focus-within { box-shadow: 0 0 0 1px var(--ui-tac-danger-edge-focus), 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
.ui-tac[data-readonly] .ui-tac__box { background: var(--ui-tac-readonly); box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.08); cursor: default; }
.ui-tac[data-disabled] .ui-tac__box { background: var(--ui-tac-readonly); box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06); cursor: not-allowed; }
.ui-tac[data-disabled] { opacity: 0.55; }

.ui-tac__input {
  display: block;
  flex: 1;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 7px 10px;
  border: 0;
  border-radius: inherit;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: var(--fs);
  line-height: var(--lh);
  color: var(--ui-tac-ink);
  overflow-wrap: anywhere;
  resize: none;
  overflow-y: hidden;
  scrollbar-width: thin;
  -webkit-appearance: none;
  appearance: none;
}
/* The corner button keeps clear of the text */
.ui-tac[data-expandable] .ui-tac__input { padding-inline-end: 36px; }
.ui-tac__input::placeholder { color: var(--ui-tac-faint); opacity: 1; }
.ui-tac__input:disabled { cursor: not-allowed; }
.ui-tac__input[data-gliding] { transition: height 300ms var(--ui-tac-ease); }

/* More room: a small ghost button in the top corner */
.ui-tac__expand {
  position: absolute;
  top: 4px;
  inset-inline-end: 4px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--ui-tac-icon);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-tac__expand:hover { background: var(--ui-tac-wash); color: var(--ui-tac-ink); }
.ui-tac__expand:focus-visible { outline: 2px solid var(--ui-tac-focus); outline-offset: -2px; }
.ui-tac__expand svg { display: block; }
.ui-tac__swap { display: grid; animation: ui-tac-swap 280ms var(--ui-tac-ease); }
@media (pointer: coarse) {
  .ui-tac__expand { width: 32px; height: 32px; }
  .ui-tac__expand::before { content: ""; position: absolute; inset: -4px; }
  .ui-tac[data-expandable] .ui-tac__input { padding-inline-end: 42px; }
}

/* Under the field: the hint, or the error in its place, and the count */
.ui-tac__foot { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.ui-tac__message {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--ui-tac-subtle);
  overflow-wrap: anywhere;
  animation: ui-tac-message 260ms var(--ui-tac-ease);
}
.ui-tac[data-invalid] .ui-tac__message { color: var(--ui-tac-danger); }
.ui-tac__count { flex: none; margin-left: auto; font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; color: var(--ui-tac-faint); transition: color 140ms ease; }
.ui-tac__count[data-full] { color: var(--ui-tac-muted); }
.ui-tac__count[data-over] { color: var(--ui-tac-danger); }

@keyframes ui-tac-nudge {
  30% { transform: translateX(-3px); }
  65% { transform: translateX(2px); }
}
@keyframes ui-tac-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}
@keyframes ui-tac-swap {
  from { opacity: 0; transform: scale(0.6); filter: blur(2px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-tac *, .ui-tac[data-invalid] .ui-tac__box { animation-duration: 1ms !important; }
  .ui-tac__box, .ui-tac__input[data-gliding] { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-tac {
  --ui-tac-title: var(--sb-main, rgba(255, 255, 255, 0.92));
  --ui-tac-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-tac-muted: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-tac-subtle: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-tac-faint: var(--sb-placeholder, rgba(254, 254, 254, 0.3));
  --ui-tac-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-tac-surface: var(--sb-surface, #1e1e20);
  --ui-tac-wash: rgba(255, 255, 255, 0.07);
  --ui-tac-readonly: rgba(255, 255, 255, 0.03);
  --ui-tac-shadow: 0 0 0 0.5px var(--sb-border, rgba(254, 254, 254, 0.14)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tac-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(253, 253, 253, 0.2)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tac-shadow-focus: 0 0 0 1px var(--sb-border-strong, rgba(255, 255, 255, 0.3)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tac-danger: var(--sb-danger, #fd8b78);
  --ui-tac-danger-edge: color-mix(in srgb, var(--sb-red, #fe6a60) 50%, transparent);
  --ui-tac-danger-edge-focus: rgba(255, 99, 105, 0.75);
  --ui-tac-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-tac[data-readonly] .ui-tac__box,
:where(.dark, [data-theme="dark"]) .ui-tac[data-disabled] .ui-tac__box { box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.12); }
</style>
