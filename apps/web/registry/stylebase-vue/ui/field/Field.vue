<script setup lang="ts">
/*
 * Field – label, description and error around any control, with the ids and validation wired up.
 * Put an Input (or another control that reads the field) inside. The check runs on submit by default,
 * on blur or on every change with validationMode, with the browser's rules (required, type="email"…)
 * and your own validate function. Clean style through Tailwind classes.
 */
import { cn } from "cn"
import { computed, provide, ref, useAttrs, useId, watch } from "vue"

import {
  DEFAULT_VALIDITY,
  FIELD,
  stateAttrs,
  type FieldState,
  type FieldValidate,
  type FieldValidationMode,
  type FieldValidity,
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
    /** When the check runs. With onSubmit it runs on Enter, and through the exposed validate() */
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

const attrs = useAttrs()

const touchedState = ref(false)
const dirtyState = ref(false)
const filled = ref(false)
const focused = ref(false)
const dirty = computed(() => props.dirty ?? dirtyState.value)
const touched = computed(() => props.touched ?? touchedState.value)
// Whether the value was ever changed – only then does a missing required value count as an error
let markedDirty = dirty.value
watch(
  () => props.dirty,
  (v) => {
    if (v !== undefined) markedDirty = v
  }
)

const validity = ref<FieldValidity>({
  state: { ...DEFAULT_VALIDITY },
  error: "",
  errors: [],
  value: null,
  initialValue: null,
})
const invalid = computed(() => props.invalid === true)
// The invalid prop keeps the field invalid even while disabled; the field's own checks don't run then
const state = computed<FieldState>(() => ({
  disabled: props.disabled,
  touched: touched.value,
  dirty: dirty.value,
  valid: invalid.value ? false : props.disabled ? null : validity.value.state.valid,
  filled: filled.value,
  focused: focused.value,
}))

function setDirty(value: boolean) {
  if (props.dirty !== undefined) return
  if (value) markedDirty = true
  dirtyState.value = value
}
function setTouched(value: boolean) {
  if (props.touched === undefined) touchedState.value = value
}

/* ---------- Validation ---------- */

const keys = Object.keys(DEFAULT_VALIDITY) as ValidityKey[]
let input: HTMLInputElement | null = null
let initialCaptured = false
let commitId = 0
let timer = 0
// The message this field put on the control, and the one it replaced
let custom: [HTMLInputElement, string, string] | null = null

const makeState = (customError: boolean) => ({ ...DEFAULT_VALIDITY, valid: !customError, customError })
const nativeErrors = (el: HTMLInputElement | null) =>
  el && el.validationMessage ? [el.validationMessage] : []
const validateOnChange = () => props.validationMode === "onChange"

function nativeState(el: HTMLInputElement) {
  const next = { ...DEFAULT_VALIDITY }
  for (const key of keys) (next as Record<string, boolean | null>)[key] = el.validity[key]
  let onlyMissing = false
  for (const key of keys) {
    if (key === "valid") continue
    if (key === "valueMissing" && next[key]) onlyMissing = true
    else if (next[key]) return next
  }
  // A missing required value only counts once the value was changed, to keep the noise down
  if (onlyMissing && !markedDirty) {
    next.valid = true
    next.valueMissing = false
  }
  return next
}

function setCustomValidity(el: HTMLInputElement, message: string) {
  // Never put a native message back as a custom one
  const displaced = el.validity.customError ? el.validationMessage : ""
  const owned = message.replace(/\r\n?/g, "\n")
  el.setCustomValidity(owned)
  custom = [el, owned, displaced]
}
function clearCustomValidity() {
  const record = custom
  custom = null
  if (record && (!record[0].willValidate || record[0].validationMessage === record[1]))
    record[0].setCustomValidity(record[2])
}

async function commit(value: unknown, revalidate = false) {
  const id = ++commitId
  const publish = (next: typeof DEFAULT_VALIDITY, messages: string[]) => {
    const errors = next.valid === false ? messages : []
    validity.value = { value, state: next, error: errors[0] ?? "", errors, initialValue: validity.value.initialValue }
  }
  let el = input
  const refresh = () => {
    el = input
    return el?.willValidate ? nativeState(el) : makeState(false)
  }

  if (revalidate) {
    if (state.value.valid !== false || !el) return
    if (!el.validity.valueMissing) {
      // The required value is there now – the field is fine until the next full check (blur, Enter, submit)
      clearCustomValidity()
      const foreign = input?.validity.customError ? nativeErrors(input) : []
      publish(makeState(foreign.length > 0), foreign)
      return
    }
    // Other native errors wait for the next full check
    for (const key of keys)
      if (key !== "valid" && key !== "valueMissing" && key !== "customError" && el.validity[key]) return
  }
  window.clearTimeout(timer)
  // Don't read this field's own earlier message back as a native one
  clearCustomValidity()
  let next = refresh()
  let errors = nativeErrors(el)

  // The browser's rules come first, except while checking on every change
  if (errors.length === 0 || validateOnChange()) {
    const out = props.validate ? props.validate(value, {}) : null
    let result: string | string[] | null | undefined
    if (out && typeof out === "object" && "then" in out) {
      // While the check runs the field is neither valid nor invalid – unless the browser already said invalid
      if (next.valid === false) publish(next, errors)
      else if (props.validationMode === "onSubmit" || !validity.value.state.customError) {
        next.valid = null
        publish(next, errors)
      }
      result = await out
      if (id !== commitId) return
      next = refresh()
    } else result = out as typeof result

    errors = result ? ([] as string[]).concat(result).filter(Boolean) : []
    if (errors.length) {
      next.valid = false
      next.customError = true
      if (el?.willValidate) setCustomValidity(el, errors.join("\n"))
    } else errors = nativeErrors(el)
  }
  publish(next, errors)
}

function change(value: unknown) {
  window.clearTimeout(timer)
  commitId++
  const onChange = validateOnChange()
  if (onChange && value !== "" && props.validationDebounceTime)
    timer = window.setTimeout(() => commit(value), props.validationDebounceTime)
  else commit(value, !onChange)
}

/* ---------- Ids ---------- */

const controlId = ref(useId())
const labelId = ref<string>()
const messageIds = ref<string[]>([])

function addMessage(id: string) {
  messageIds.value = [...messageIds.value, id]
  return () => {
    messageIds.value = messageIds.value.filter((m) => m !== id)
  }
}

provide(FIELD, {
  state,
  validity,
  controlId,
  labelId,
  addMessage,
  control: {
    base: (own) => ({
      id: controlId.value,
      name: props.name ?? own.name,
      disabled: props.disabled || Boolean(own.disabled),
      "aria-labelledby": labelId.value,
    }),
    validation: (describedBy, disabled) => {
      const ids = typeof describedBy === "string" && describedBy ? describedBy.split(" ") : []
      ids.push(...messageIds.value)
      return {
        "aria-describedby": [...new Set(ids)].join(" ") || undefined,
        "aria-invalid": state.value.valid === false && !state.value.disabled && !disabled ? true : undefined,
      }
    },
    data: (disabled) => stateAttrs({ ...state.value, disabled: props.disabled || Boolean(disabled) }),
    register(el, id, value) {
      input = el
      if (!el) {
        window.clearTimeout(timer)
        commitId++
        return
      }
      if (id) controlId.value = id
      const current = value ?? el.value
      filled.value = current !== ""
      // The baseline for "changed" is taken once, from the first control
      if (!initialCaptured) {
        initialCaptured = true
        validity.value = { ...validity.value, initialValue: current }
      }
    },
    input(value) {
      setDirty(value !== (validity.value.initialValue ?? ""))
      filled.value = value !== ""
      change(value)
    },
    valueChanged(value) {
      setDirty(value !== (validity.value.initialValue ?? ""))
      filled.value = value !== ""
      change(value)
    },
    focus() {
      if (!props.disabled) focused.value = true
    },
    blur(value) {
      setTouched(true)
      focused.value = false
      if (props.validationMode === "onBlur") commit(value)
    },
    enter(value) {
      setTouched(true)
      commit(value)
    },
  },
})

defineExpose({
  /** Runs the check now, e.g. before you send the form yourself */
  validate() {
    markedDirty = true
    commit(input ? input.value : validity.value.value)
  },
})

const rootAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  return {
    "data-slot": "field",
    ...rest,
    ...stateAttrs(state.value),
    class: cn(
      "group/field flex min-w-0 flex-col gap-1.5 text-[13px] leading-5 data-disabled:opacity-55",
      className as string
    ),
  }
})
</script>

<template>
  <component :is="as" v-bind="rootAttrs">
    <slot />
  </component>
</template>
