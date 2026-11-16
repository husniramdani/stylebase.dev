<script setup lang="ts">
/*
 * Field – label, description and error around any control, on @ui-sdk/vue.
 * UI SDK ties the control to its label, description and errors, and reads the browser's rules (required,
 * type="email"…). Stylebase adds your own validate function, validationMode (the check runs on Enter and submit by
 * default, on blur or on every change otherwise), and the data-touched, data-dirty, data-filled and data-valid states.
 */
import { Field as FieldPrimitive } from "@ui-sdk/vue/field"
import { cn } from "cn"
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useAttrs,
  watchPostEffect,
  type ComponentPublicInstance,
} from "vue"

import {
  FIELD,
  FIELD_EXTRA,
  type FieldValidate,
  type FieldValidationMode,
  type ValidityKey,
} from "./context"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** The name sent with the form – it wins over a name on the control */
    name?: string
    /** Marks the field invalid, e.g. when a server or form library owns the errors */
    invalid?: boolean
    /** Your own check: return an error message to fail, or nothing to pass */
    validate?: FieldValidate
    /** When the check runs. With onSubmit it runs on Enter, on submit, and through the exposed validate() */
    validationMode?: FieldValidationMode
    /** Milliseconds to wait between checks when validationMode is onChange */
    validationDebounceTime?: number
    /** Disables the control and fades the whole field */
    disabled?: boolean
    /** Sets the changed state yourself, e.g. from a form library */
    dirty?: boolean
    /** Sets the touched state yourself, e.g. from a form library */
    touched?: boolean
    /** The element to render in place of the <div> */
    as?: string
  }>(),
  {
    name: undefined,
    invalid: undefined,
    validate: undefined,
    validationMode: "onSubmit",
    validationDebounceTime: 0,
    dirty: undefined,
    touched: undefined,
    as: "div",
  }
)

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

const KEYS: ValidityKey[] = [
  "badInput",
  "customError",
  "patternMismatch",
  "rangeOverflow",
  "rangeUnderflow",
  "stepMismatch",
  "tooLong",
  "tooShort",
  "typeMismatch",
  "valueMissing",
]

const attrs = useAttrs()
const rootRef = ref<ComponentPublicInstance | null>(null)
const touchedState = ref(false)
const dirtyState = ref(false)
const filled = ref(false)
// The rules that failed when a check last showed: {} when it passed, null before any check showed
const failed = ref<Partial<Record<ValidityKey, boolean>> | null>(null)

// Each control's starting value: the field is dirty while one differs
const initial = new WeakMap<Control, string>()
// A missing required value only counts once the value was changed, to keep the noise down
let changedOnce = false
let run = 0
let timer = 0

const control = (): Control | null => {
  const root = rootRef.value?.$el as HTMLElement | undefined
  const el = root?.querySelector?.("input, textarea, select")
  return el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
    ? el
    : null
}
const isControl = (target: EventTarget | null) =>
  target !== null && target === control()
const formValues = (el: Control) =>
  el.form ? Object.fromEntries(new FormData(el.form)) : {}

/** Runs the browser's rules and validate; with show, the result shows */
function check(el: Control, show: boolean) {
  const id = ++run
  window.clearTimeout(timer)
  const apply = (result: string | string[] | null | undefined) => {
    if (id !== run) return
    if (props.validate)
      el.setCustomValidity(
        result ? ([] as string[]).concat(result).filter(Boolean).join("\n") : ""
      )
    if (!show) return
    const v = el.validity
    const rules = KEYS.filter((key) => v[key])
    const onlyMissing = rules.length === 1 && rules[0] === "valueMissing"
    failed.value =
      rules.length === 0 || (onlyMissing && !changedOnce)
        ? {}
        : Object.fromEntries(rules.map((key) => [key, true]))
  }
  if (!props.validate) return apply(undefined)
  el.setCustomValidity("")
  // The browser's rules come first, except while checking on every change
  if (!el.validity.valid && props.validationMode !== "onChange")
    return apply(undefined)
  const out = props.validate(el.value, formValues(el))
  if (out instanceof Promise) out.then(apply)
  else apply(out)
}

const initialOf = (el: Control) =>
  initial.get(el) ??
  (el instanceof HTMLSelectElement ? el.value : el.defaultValue)

function changed(el: Control, value: string) {
  filled.value = value !== ""
  if (props.dirty === undefined) dirtyState.value = value !== initialOf(el)
  if (value !== initialOf(el)) changedOnce = true
  if (props.validationMode === "onChange") {
    if (value !== "" && props.validationDebounceTime) {
      window.clearTimeout(timer)
      run++
      timer = window.setTimeout(
        () => check(el, true),
        props.validationDebounceTime
      )
    } else check(el, true)
    return
  }
  // A shown error clears as soon as the required value is there; other rules wait for the next full check
  if (failed.value && Object.keys(failed.value).length) {
    if (el.validity.valueMissing) check(el, true)
    else {
      run++
      if (props.validate) el.setCustomValidity("")
      failed.value = {}
    }
  } else if (props.validate) check(el, false)
}

function onInput(event: Event) {
  const el = event.target
  if (isControl(el)) changed(el as Control, (el as Control).value)
  // Another control that changes, like a combobox's form value, makes the field filled and dirty
  else if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  ) {
    filled.value = (control()?.value ?? "") !== ""
    const dirty = el.value !== initialOf(el)
    if (props.dirty === undefined) dirtyState.value = dirty
    if (dirty) changedOnce = true
  }
}
function onFocusout(event: FocusEvent) {
  if (!isControl(event.target)) return
  if (props.touched === undefined) touchedState.value = true
  if (props.validationMode === "onBlur") check(event.target as Control, true)
}
// Enter in an Input runs the check, as a submit would
function onKeydown(event: KeyboardEvent) {
  if (event.key !== "Enter" || !isControl(event.target)) return
  if ((event.target as Element).getAttribute("data-slot") !== "input") return
  if (props.touched === undefined) touchedState.value = true
  check(event.target as Control, true)
}

provide(FIELD, {
  valueChanged(value) {
    const el = control()
    if (el) changed(el, value)
  },
})

onMounted(() => {
  const root = rootRef.value?.$el as HTMLElement | undefined
  root
    ?.querySelectorAll?.("input, textarea, select")
    .forEach((el) => initial.set(el as Control, (el as Control).value))
  filled.value = (control()?.value ?? "") !== ""
})
onBeforeUnmount(() => window.clearTimeout(timer))

const extra = computed(() => {
  const on = (v: boolean | undefined) => (v ? "" : undefined)
  return {
    "data-touched": on(props.touched ?? touchedState.value),
    "data-dirty": on(props.dirty ?? dirtyState.value),
    "data-filled": on(filled.value),
    "data-valid": on(
      failed.value !== null && Object.keys(failed.value).length === 0
    ),
  }
})
provide(FIELD_EXTRA, { attrs: extra, failed })

// UI SDK writes its states on the control; the extra ones go there too
watchPostEffect(() => {
  const el = control()
  if (!el) return
  for (const [key, value] of Object.entries(extra.value)) {
    if (value === undefined) el.removeAttribute(key)
    else el.setAttribute(key, value)
  }
})

defineExpose({
  /** Runs the check now, e.g. before you send the form yourself */
  validate() {
    changedOnce = true
    const el = control()
    if (el) check(el, true)
  },
})

const rootAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  return {
    "data-slot": "field",
    ...rest,
    ...extra.value,
    class: cn(
      "group/field flex min-w-0 flex-col gap-1.5 text-[13px] leading-5 data-disabled:opacity-55",
      className as string
    ),
  }
})
const invalid = computed(() =>
  props.invalid || (failed.value && Object.keys(failed.value).length)
    ? true
    : undefined
)
</script>

<template>
  <FieldPrimitive
    ref="rootRef"
    v-bind="rootAttrs"
    :name="name"
    :disabled="disabled"
    :invalid="invalid"
    @input="onInput"
    @focusout="onFocusout"
    @keydown="onKeydown"
  >
    <template v-if="as !== 'div'" #render="{ props: part }">
      <component :is="as" v-bind="part"><slot /></component>
    </template>
    <slot />
  </FieldPrimitive>
</template>
