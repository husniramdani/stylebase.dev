"use client"

import * as React from "react"
import {
  FieldDescription as FieldDescriptionPrimitive,
  FieldError as FieldErrorPrimitive,
  FieldLabel as FieldLabelPrimitive,
  Field as FieldPrimitive,
} from "@ui-sdk/react/field"
import { cn } from "cn"

// UI SDK ties the control to its label, description and errors, and reads the
// browser's validity. Stylebase adds `validate`, `validationMode`, `dirty` and
// `touched` on top: a failed check becomes the control's custom validity.

type FieldResult = string | string[] | null | undefined

type FieldProps = Omit<
  React.ComponentProps<typeof FieldPrimitive>,
  "className"
> & {
  className?: string
  /** Your own check. Return an error message to fail, or nothing to pass. */
  validate?: (
    value: unknown,
    formValues: Record<string, unknown>
  ) => FieldResult | Promise<FieldResult>
  /** When the check shows: after a submit (default), when the control loses focus, or on every change */
  validationMode?: "onSubmit" | "onBlur" | "onChange"
  /** Milliseconds to wait between checks when validationMode is onChange */
  validationDebounceTime?: number
  /** Sets the changed state yourself, for example from a form library */
  dirty?: boolean
  /** Sets the touched state yourself, for example from a form library */
  touched?: boolean
}

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement

const isControl = (el: EventTarget | null): el is Control =>
  el instanceof HTMLInputElement ||
  el instanceof HTMLTextAreaElement ||
  el instanceof HTMLSelectElement

const formValues = (el: Control) =>
  el.form ? Object.fromEntries(new FormData(el.form)) : {}

function Field({
  className,
  validate,
  validationMode = "onSubmit",
  validationDebounceTime = 0,
  dirty: dirtyProp,
  touched: touchedProp,
  invalid,
  onBlur,
  onChange,
  ...props
}: FieldProps) {
  const [touchedState, setTouched] = React.useState(false)
  const [dirtyState, setDirty] = React.useState(false)
  // Whether a failed check shows now; with onSubmit, UI SDK shows it once a submit finds it.
  const [failed, setFailed] = React.useState<boolean | undefined>(undefined)
  const run = React.useRef(0)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  const check = (el: Control, show: boolean) => {
    if (!validate) return
    const id = ++run.current
    const apply = (result: FieldResult) => {
      if (id !== run.current) return
      const message = Array.isArray(result) ? result.join(" ") : (result ?? "")
      el.setCustomValidity(message)
      if (show) setFailed(!el.validity.valid)
    }
    const result = validate(el.value, formValues(el))
    if (result instanceof Promise) result.then(apply)
    else apply(result)
  }

  return (
    <FieldPrimitive
      data-touched={(touchedProp ?? touchedState) ? "" : undefined}
      data-dirty={(dirtyProp ?? dirtyState) ? "" : undefined}
      invalid={invalid ?? failed}
      className={cn(
        "group/field flex min-w-0 flex-col gap-1.5 text-[13px] leading-5 data-disabled:opacity-55",
        className
      )}
      onBlur={(event: React.FocusEvent<HTMLDivElement>) => {
        onBlur?.(event)
        if (!isControl(event.target)) return
        setTouched(true)
        check(event.target, validationMode === "onBlur" || failed !== undefined)
      }}
      onChange={(event: React.ChangeEvent<HTMLDivElement>) => {
        onChange?.(event)
        const el = event.target
        if (!isControl(el)) return
        setDirty(
          el instanceof HTMLSelectElement || el.value !== el.defaultValue
        )
        const show = validationMode === "onChange" || failed !== undefined
        clearTimeout(timer.current)
        if (show && validationDebounceTime > 0) {
          timer.current = setTimeout(
            () => check(el, true),
            validationDebounceTime
          )
        } else {
          check(el, show)
        }
      }}
      {...props}
    />
  )
}

function FieldLabel({
  className,
  ...props
}: Omit<React.ComponentProps<typeof FieldLabelPrimitive>, "className"> & {
  className?: string
}) {
  return (
    <FieldLabelPrimitive
      className={cn(
        "flex items-baseline gap-1.5 font-medium text-ink",
        className
      )}
      {...props}
    />
  )
}

function FieldDescription({
  className,
  ...props
}: Omit<React.ComponentProps<typeof FieldDescriptionPrimitive>, "className"> & {
  className?: string
}) {
  return (
    <FieldDescriptionPrimitive
      className={cn("text-xs text-muted", className)}
      {...props}
    />
  )
}

function FieldError({
  className,
  ...props
}: Omit<React.ComponentProps<typeof FieldErrorPrimitive>, "className"> & {
  className?: string
}) {
  return (
    <FieldErrorPrimitive
      className={cn("text-xs text-danger", className)}
      {...props}
    />
  )
}

export { Field, FieldDescription, FieldError, FieldLabel }
