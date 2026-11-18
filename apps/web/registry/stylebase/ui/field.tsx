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
// `touched` on top: a failed check becomes the control's custom validity. Every
// part, and the control, gets data-touched, data-dirty, data-filled and
// data-valid next to UI SDK's own data-* states.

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
  /** Gives you a validate() function to run the check from code */
  actionsRef?: React.RefObject<{ validate: () => void } | null>
}

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
type ValidityKey = Exclude<keyof ValidityState, "valid">
type Failed = Partial<Record<ValidityKey, boolean>> | null

const RULES: ValidityKey[] = [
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

const isControl = (el: EventTarget | null): el is Control =>
  el instanceof HTMLInputElement ||
  el instanceof HTMLTextAreaElement ||
  el instanceof HTMLSelectElement

const formValues = (el: Control) =>
  el.form ? Object.fromEntries(new FormData(el.form)) : {}

const FieldExtra = React.createContext<{
  attrs: Record<string, string | undefined>
  /** The rules that failed when a check showed: {} when it passed, null before any check showed */
  failed: Failed
}>({ attrs: {}, failed: null })

function Field({
  className,
  validate,
  validationMode = "onSubmit",
  validationDebounceTime = 0,
  dirty: dirtyProp,
  touched: touchedProp,
  actionsRef,
  invalid,
  onBlur,
  onChange,
  onKeyDown,
  onInput,
  ref,
  ...props
}: FieldProps) {
  const [touchedState, setTouched] = React.useState(false)
  const [dirtyState, setDirty] = React.useState(false)
  const [filled, setFilled] = React.useState(false)
  const [failed, setFailed] = React.useState<Failed>(null)
  const root = React.useRef<HTMLDivElement | null>(null)
  // Each control's starting value: the field is dirty while one differs
  const initial = React.useRef(new WeakMap<Control, string>())
  const recorded = React.useRef(false)
  // A missing required value only counts once the value was changed, to keep the noise down
  const changedOnce = React.useRef(false)
  const run = React.useRef(0)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)

  const control = () => {
    const el = root.current?.querySelector("input, textarea, select") ?? null
    return isControl(el) ? el : null
  }

  /** Runs the browser's rules and validate; with show, the result shows */
  const check = (el: Control, show: boolean) => {
    const id = ++run.current
    clearTimeout(timer.current)
    const apply = (result: FieldResult) => {
      if (id !== run.current) return
      if (validate)
        el.setCustomValidity(
          result
            ? ([] as string[]).concat(result).filter(Boolean).join("\n")
            : ""
        )
      if (!show) return
      const rules = RULES.filter((key) => el.validity[key])
      const onlyMissing = rules.length === 1 && rules[0] === "valueMissing"
      setFailed(
        rules.length === 0 || (onlyMissing && !changedOnce.current)
          ? {}
          : Object.fromEntries(rules.map((key) => [key, true]))
      )
    }
    if (!validate) return apply(undefined)
    el.setCustomValidity("")
    // The browser's rules come first, except while checking on every change
    if (!el.validity.valid && validationMode !== "onChange")
      return apply(undefined)
    const result = validate(el.value, formValues(el))
    if (result instanceof Promise) result.then(apply)
    else apply(result)
  }

  React.useImperativeHandle(actionsRef, () => ({
    validate() {
      changedOnce.current = true
      const el = control()
      if (el) check(el, true)
    },
  }))

  const state = {
    "data-touched": (touchedProp ?? touchedState) ? "" : undefined,
    "data-dirty": (dirtyProp ?? dirtyState) ? "" : undefined,
    "data-filled": filled ? "" : undefined,
    "data-valid": failed && Object.keys(failed).length === 0 ? "" : undefined,
  }
  const failing = failed !== null && Object.keys(failed).length > 0

  // The control isn't rendered by the field, so its states are written on it here, as UI SDK writes its own
  React.useLayoutEffect(() => {
    const el = control()
    if (!el) return
    for (const [key, value] of Object.entries(state)) {
      if (value === undefined) el.removeAttribute(key)
      else el.setAttribute(key, value)
    }
  })

  const initialOf = (el: Control) =>
    initial.current.get(el) ??
    (el instanceof HTMLSelectElement ? el.value : el.defaultValue)

  React.useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <FieldExtra.Provider value={{ attrs: state, failed }}>
      <FieldPrimitive
        ref={(el: HTMLDivElement | null) => {
          // On mount: each control's starting value, and whether it starts filled
          if (el && !recorded.current) {
            recorded.current = true
            el.querySelectorAll("input, textarea, select").forEach((c) =>
              initial.current.set(c as Control, (c as Control).value)
            )
            const first = el.querySelector("input, textarea, select")
            setFilled(isControl(first) && first.value !== "")
          }
          root.current = el
          if (typeof ref === "function") ref(el)
          else if (ref) ref.current = el
        }}
        {...state}
        invalid={invalid || failing ? true : undefined}
        className={cn(
          "group/field flex min-w-0 flex-col gap-1.5 text-[13px] leading-5 data-disabled:opacity-55",
          className
        )}
        onBlur={(event: React.FocusEvent<HTMLDivElement>) => {
          onBlur?.(event)
          if (event.target !== control()) return
          setTouched(true)
          if (validationMode === "onBlur") check(event.target as Control, true)
        }}
        // Any control that changes, like a combobox's form value, makes the field filled and dirty
        onInput={(event: React.InputEvent<HTMLDivElement>) => {
          onInput?.(event)
          const el = event.target
          if (!isControl(el)) return
          setFilled((control()?.value ?? "") !== "")
          const changed = el.value !== initialOf(el)
          setDirty(changed)
          if (changed) changedOnce.current = true
        }}
        // Enter in an Input runs the check, as a submit would
        onKeyDown={(event: React.KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event)
          const el = event.target
          if (event.key !== "Enter" || el !== control()) return
          if ((el as Element).getAttribute("data-slot") !== "input") return
          setTouched(true)
          check(el as Control, true)
        }}
        onChange={(event: React.ChangeEvent<HTMLDivElement>) => {
          onChange?.(event)
          const el = event.target
          if (!isControl(el) || el !== control()) return
          if (validationMode === "onChange") {
            if (el.value !== "" && validationDebounceTime > 0) {
              clearTimeout(timer.current)
              run.current++
              timer.current = setTimeout(
                () => check(el, true),
                validationDebounceTime
              )
            } else check(el, true)
            return
          }
          // A shown error clears as soon as the required value is there; other rules wait for the next full check
          if (failing) {
            if (el.validity.valueMissing) check(el, true)
            else {
              run.current++
              if (validate) el.setCustomValidity("")
              setFailed({})
            }
          } else if (validate) check(el, false)
        }}
        {...props}
      />
    </FieldExtra.Provider>
  )
}

function FieldLabel({
  className,
  nativeLabel,
  ...props
}: Omit<React.ComponentProps<typeof FieldLabelPrimitive>, "className"> & {
  className?: string
  /** Kept for compatibility: UI SDK finds out itself whether the label is a native <label> */
  nativeLabel?: boolean
}) {
  void nativeLabel
  return (
    <FieldLabelPrimitive
      {...React.useContext(FieldExtra).attrs}
      className={cn(
        "flex items-baseline gap-1.5 font-medium text-main",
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
      {...React.useContext(FieldExtra).attrs}
      className={cn("text-xs text-muted", className)}
      {...props}
    />
  )
}

function FieldError({
  className,
  match,
  children,
  ...props
}: Omit<React.ComponentProps<typeof FieldErrorPrimitive>, "className"> & {
  className?: string
}) {
  const { attrs, failed } = React.useContext(FieldExtra)
  return (
    <FieldErrorPrimitive
      {...attrs}
      // A rule named in match is read from the check the field showed; UI SDK reads it only for checks it showed
      match={
        typeof match === "string" && failed
          ? Boolean(failed[match as ValidityKey])
          : match
      }
      className={cn("text-xs text-danger", className)}
      {...props}
    >
      {children ??
        (({ message }: { message: string }) => {
          // validate can return several messages: they show as a list
          const lines = message.split("\n").filter(Boolean)
          return lines.length > 1 ? (
            <ul>
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : (
            message
          )
        })}
    </FieldErrorPrimitive>
  )
}

export { Field, FieldDescription, FieldError, FieldLabel }
