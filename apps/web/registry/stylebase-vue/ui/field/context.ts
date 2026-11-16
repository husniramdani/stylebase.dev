import type { ValidityKey } from "@ui-sdk/vue/field"
import type { ComputedRef, InjectionKey, Ref } from "vue"

export type { ValidityKey }

export type FieldValidationMode = "onSubmit" | "onBlur" | "onChange"

type FieldResult = string | string[] | null | undefined

/** Your own check: return an error message to fail, or nothing to pass */
export type FieldValidate = (
  value: unknown,
  formValues: Record<string, unknown>
) => FieldResult | Promise<FieldResult>

export type FieldState = {
  disabled: boolean
  touched: boolean
  dirty: boolean
  /** null until the first check */
  valid: boolean | null
  filled: boolean
  focused: boolean
}

/** What Stylebase adds to UI SDK's field, for its parts: the extra data-* states, and the failed rules of a check it showed */
export type FieldExtra = {
  attrs: ComputedRef<Record<string, string | undefined>>
  /** The rules that failed when a check showed, or null while UI SDK decides what shows */
  failed: Ref<Partial<Record<ValidityKey, boolean>> | null>
}

export const FIELD_EXTRA: InjectionKey<FieldExtra> = Symbol("stylebase.field-extra")

/** What Input tells a surrounding Field. Input declares the same key, so it works without Field. */
export type FieldControlHooks = {
  /** A bound value changed from outside, which fires no input event */
  valueChanged: (value: string) => void
}

export const FIELD = Symbol.for("stylebase.field") as InjectionKey<FieldControlHooks>
