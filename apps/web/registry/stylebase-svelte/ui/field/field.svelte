<!--
  Field – label, description and error around any control, on @ui-sdk/svelte.
  UI SDK ties the control to its label, description and errors, and reads the browser's rules (required,
  type="email"…). Stylebase adds your own validate function, validationMode (the check runs on Enter and submit by
  default, on blur or on every change otherwise), and the data-touched, data-dirty, data-filled and data-valid states.
-->
<script lang="ts" module>
  import type { ValidityKey } from "@ui-sdk/svelte/field";
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type { ValidityKey };

  export type FieldValidationMode = "onSubmit" | "onBlur" | "onChange";

  type FieldResult = string | string[] | null | undefined;

  /** Your own check: return an error message to fail, or nothing to pass */
  export type FieldValidate = (
    value: unknown,
    formValues: Record<string, unknown>
  ) => FieldResult | Promise<FieldResult>;

  export type FieldState = {
    disabled: boolean;
    touched: boolean;
    dirty: boolean;
    /** null until the first check */
    valid: boolean | null;
    filled: boolean;
    focused: boolean;
  };

  /** What Stylebase adds to UI SDK's field, for its parts: the extra data-* states, and the failed rules of a check it showed */
  export type FieldExtra = {
    readonly attrs: Record<string, string | undefined>;
    /** The rules that failed when a check showed: {} when it passed, null while UI SDK decides what shows */
    readonly failed: Partial<Record<ValidityKey, boolean>> | null;
  };
  export const FIELD_EXTRA = Symbol("stylebase.field-extra");

  /** What Input tells a surrounding Field. Input declares the same key, so it works without Field. */
  export const FIELD = Symbol.for("stylebase.field");

  export type FieldProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** The name sent with the form – it wins over a name on the control */
    name?: string;
    /** Marks the field invalid, e.g. when a server or form library owns the errors */
    invalid?: boolean;
    /** Your own check: return an error message to fail, or nothing to pass */
    validate?: FieldValidate;
    /** When the check runs. onSubmit (the default) checks on Enter, on submit and through validate() */
    validationMode?: FieldValidationMode;
    /** Milliseconds to wait between checks when validationMode is onChange */
    validationDebounceTime?: number;
    /** Disables the control and fades the whole field */
    disabled?: boolean;
    /** Sets the changed state yourself, e.g. from a form library */
    dirty?: boolean;
    /** Sets the touched state yourself, e.g. from a form library */
    touched?: boolean;
    /** The <div>, for focus or measuring */
    ref?: HTMLDivElement | null;
    children?: Snippet;
  };

  type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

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
  ];

  const isControl = (el: unknown): el is Control =>
    el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
</script>

<script lang="ts">
  import { Field as FieldPrimitive } from "@ui-sdk/svelte/field";
  import { cn } from "cn";
  import { onDestroy, onMount, setContext } from "svelte";

  let {
    name,
    invalid: invalidProp,
    validate: validateProp,
    validationMode = "onSubmit",
    validationDebounceTime = 0,
    disabled = false,
    dirty: dirtyProp,
    touched: touchedProp,
    class: className,
    ref = $bindable(null),
    children,
    oninput,
    onfocusout,
    onkeydown,
    ...rest
  }: FieldProps = $props();

  let touchedState = $state(false);
  let dirtyState = $state(false);
  let filled = $state(false);
  let failed = $state.raw<Partial<Record<ValidityKey, boolean>> | null>(null);

  // Each control's starting value: the field is dirty while one differs
  const initial = new WeakMap<Control, string>();
  // A missing required value only counts once the value was changed, to keep the noise down
  let changedOnce = false;
  let run = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const control = (): Control | null => {
    const el = ref?.querySelector("input, textarea, select");
    return isControl(el) ? el : null;
  };
  const initialOf = (el: Control) => initial.get(el) ?? (el instanceof HTMLSelectElement ? el.value : el.defaultValue);
  const formValues = (el: Control) => (el.form ? Object.fromEntries(new FormData(el.form)) : {});

  /** Runs the browser's rules and validate; with show, the result shows */
  function check(el: Control, show: boolean) {
    const id = ++run;
    clearTimeout(timer);
    const apply = (result: FieldResult) => {
      if (id !== run) return;
      if (validateProp) el.setCustomValidity(result ? ([] as string[]).concat(result).filter(Boolean).join("\n") : "");
      if (!show) return;
      const rules = RULES.filter((key) => el.validity[key as keyof ValidityState]);
      const onlyMissing = rules.length === 1 && rules[0] === "valueMissing";
      failed = rules.length === 0 || (onlyMissing && !changedOnce) ? {} : Object.fromEntries(rules.map((key) => [key, true]));
    };
    if (!validateProp) return apply(undefined);
    el.setCustomValidity("");
    // The browser's rules come first, except while checking on every change
    if (!el.validity.valid && validationMode !== "onChange") return apply(undefined);
    const out = validateProp(el.value, formValues(el));
    if (out instanceof Promise) out.then(apply);
    else apply(out);
  }

  const failing = $derived(failed !== null && Object.keys(failed).length > 0);

  function changed(el: Control, value: string) {
    filled = value !== "";
    dirtyState = value !== initialOf(el);
    if (dirtyState) changedOnce = true;
    if (validationMode === "onChange") {
      if (value !== "" && validationDebounceTime) {
        clearTimeout(timer);
        run++;
        timer = setTimeout(() => check(el, true), validationDebounceTime);
      } else check(el, true);
      return;
    }
    // A shown error clears as soon as the required value is there; other rules wait for the next full check
    if (failing) {
      if (el.validity.valueMissing) check(el, true);
      else {
        run++;
        if (validateProp) el.setCustomValidity("");
        failed = {};
      }
    } else if (validateProp) check(el, false);
  }

  function handleInput(event: Event & { currentTarget: EventTarget & HTMLDivElement }) {
    oninput?.(event);
    const el = event.target;
    if (!isControl(el)) return;
    if (el === control()) return changed(el, el.value);
    // Another control that changes, like a combobox's form value, makes the field filled and dirty
    filled = (control()?.value ?? "") !== "";
    dirtyState = el.value !== initialOf(el);
    if (dirtyState) changedOnce = true;
  }
  function handleFocusout(event: FocusEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onfocusout?.(event);
    const el = event.target;
    if (el !== control()) return;
    touchedState = true;
    if (validationMode === "onBlur") check(el as Control, true);
  }
  // Enter in an Input runs the check, as a submit would
  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onkeydown?.(event);
    const el = event.target;
    if (event.key !== "Enter" || el !== control()) return;
    if ((el as Element).getAttribute("data-slot") !== "input") return;
    touchedState = true;
    check(el as Control, true);
  }

  setContext(FIELD, {
    valueChanged(value: string) {
      const el = control();
      if (el) changed(el, value);
    },
  });

  const extra = $derived({
    "data-touched": (touchedProp ?? touchedState) ? "" : undefined,
    "data-dirty": (dirtyProp ?? dirtyState) ? "" : undefined,
    "data-filled": filled ? "" : undefined,
    "data-valid": failed && Object.keys(failed).length === 0 ? "" : undefined,
  });
  setContext<FieldExtra>(FIELD_EXTRA, {
    get attrs() {
      return extra;
    },
    get failed() {
      return failed;
    },
  });

  onMount(() => {
    ref?.querySelectorAll("input, textarea, select").forEach((el) => initial.set(el as Control, (el as Control).value));
    filled = (control()?.value ?? "") !== "";
  });
  onDestroy(() => clearTimeout(timer));

  // UI SDK writes its states on the control; the extra ones go there too
  $effect(() => {
    const el = control();
    if (!el) return;
    for (const [key, value] of Object.entries(extra)) {
      if (value === undefined) el.removeAttribute(key);
      else el.setAttribute(key, value);
    }
  });

  /** Runs the check now, e.g. before you send the form yourself */
  export function validate() {
    changedOnce = true;
    const el = control();
    if (el) check(el, true);
  }
</script>

<FieldPrimitive
  {name}
  {disabled}
  invalid={invalidProp || failing ? true : undefined}
  data-slot="field"
  {...rest}
  {...extra}
  class={cn("group/field flex min-w-0 flex-col gap-1.5 text-[13px] leading-5 data-disabled:opacity-55", className)}
  oninput={handleInput}
  onfocusout={handleFocusout}
  onkeydown={handleKeydown}
>
  {#snippet render({ props, children: content, state })}
    <div bind:this={ref} {...props}>{@render content?.(state)}</div>
  {/snippet}
  {@render children?.()}
</FieldPrimitive>
