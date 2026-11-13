import type { ComputedRef, InjectionKey, Ref } from "vue"

export type FieldValidationMode = "onSubmit" | "onBlur" | "onChange"

type FieldResult = string | string[] | null | undefined

/** Your own check: return an error message to fail, or nothing to pass */
export type FieldValidate = (
  value: unknown,
  formValues: Record<string, unknown>
) => FieldResult | Promise<FieldResult>

export const DEFAULT_VALIDITY = {
  badInput: false,
  customError: false,
  patternMismatch: false,
  rangeOverflow: false,
  rangeUnderflow: false,
  stepMismatch: false,
  tooLong: false,
  tooShort: false,
  typeMismatch: false,
  valid: null as boolean | null,
  valueMissing: false,
}

export type ValidityKey = keyof typeof DEFAULT_VALIDITY

export type FieldValidity = {
  state: typeof DEFAULT_VALIDITY
  error: string
  errors: string[]
  value: unknown
  initialValue: unknown
}

export type FieldState = {
  disabled: boolean
  touched: boolean
  dirty: boolean
  /** null until the first check */
  valid: boolean | null
  filled: boolean
  focused: boolean
}

/** What a control (Input) uses from the field it sits in. Input declares the same shape, so it works without Field. */
export type FieldControl = {
  /** id, name, disabled and aria-labelledby – the control's own attributes go on top */
  base: (own: { id?: string; name?: string; disabled?: boolean }) => Record<string, unknown>
  /** aria-describedby (the descriptions and the shown error) and aria-invalid – on top of everything */
  validation: (describedBy: unknown, disabled?: boolean) => Record<string, unknown>
  /** The field's data-* state */
  data: (disabled?: boolean) => Record<string, string | undefined>
  register: (el: HTMLInputElement | null, id?: string, value?: string) => void
  /** The user typed into a control that keeps its own value */
  input: (value: string) => void
  /** A bound control's value changed */
  valueChanged: (value: string) => void
  focus: () => void
  blur: (value: string) => void
  enter: (value: string) => void
}

export type FieldContext = {
  state: ComputedRef<FieldState>
  validity: Ref<FieldValidity>
  controlId: Ref<string>
  labelId: Ref<string | undefined>
  /** Adds an id to the control's aria-describedby; returns the function that takes it out */
  addMessage: (id: string) => () => void
  control: FieldControl
}

export const FIELD: InjectionKey<FieldContext> = Symbol.for("stylebase.field")

/** data-disabled, data-touched, data-dirty, data-filled, data-focused, and data-valid or data-invalid once checked */
export function stateAttrs(state: FieldState) {
  const on = (v: boolean) => (v ? "" : undefined)
  return {
    "data-disabled": on(state.disabled),
    "data-touched": on(state.touched),
    "data-dirty": on(state.dirty),
    "data-filled": on(state.filled),
    "data-focused": on(state.focused),
    "data-valid": on(state.valid === true),
    "data-invalid": on(state.valid === false),
  }
}
