<!--
  Field – label, description and error around any control, with the ids and validation wired up.
  Put an Input (or another control that reads the field) inside. The check runs on submit by default, on blur or on
  every change with validationMode, with the browser's rules (required, type="email"…) and your own validate function.
  It sets the same data-* states as Base UI's Field: data-valid, data-invalid, data-touched, data-dirty, data-filled,
  data-focused and data-disabled. Clean style through Tailwind classes.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type FieldValidationMode = "onSubmit" | "onBlur" | "onChange";

  type FieldResult = string | string[] | null | undefined;

  /** Your own check: return an error message to fail, or nothing to pass */
  export type FieldValidate = (
    value: unknown,
    formValues: Record<string, unknown>
  ) => FieldResult | Promise<FieldResult>;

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
  };

  export type ValidityKey = keyof typeof DEFAULT_VALIDITY;

  export type FieldValidity = {
    state: typeof DEFAULT_VALIDITY;
    error: string;
    errors: string[];
    value: unknown;
    initialValue: unknown;
  };

  export type FieldState = {
    disabled: boolean;
    touched: boolean;
    dirty: boolean;
    /** null until the first check */
    valid: boolean | null;
    filled: boolean;
    focused: boolean;
  };

  /** What the parts and the control read from the field. Input declares the same shape, so it works without Field. */
  export type FieldContext = {
    readonly state: FieldState;
    readonly validity: FieldValidity;
    readonly name: string | undefined;
    readonly disabled: boolean;
    readonly validationMode: FieldValidationMode;
    /** The control's id: the label's for, and the input's id */
    readonly controlId: string;
    /** The label's id: the control's aria-labelledby */
    readonly labelId: string | undefined;
    /** The description and the shown error: the control's aria-describedby */
    readonly messageIds: string[];
    setLabelId: (id: string | undefined) => void;
    /** A control with its own id claims it; undefined gives it back */
    registerControlId: (source: symbol, id: string | undefined) => void;
    /** Adds an id to the control's aria-describedby; returns the function that takes it out */
    addMessage: (id: string) => () => void;
    setDirty: (value: boolean) => void;
    setTouched: (value: boolean) => void;
    setFilled: (value: boolean) => void;
    setFocused: (value: boolean) => void;
    /** The input the browser's rules are read from */
    setInput: (el: HTMLInputElement | null) => void;
    /** The control's value (a bound value, or undefined to read the input); undefined unregisters */
    registerControl: (
      source: symbol,
      registration: { value: string | undefined } | undefined
    ) => void;
    /** A changed value: checks it now, after the debounce, or only clears a fixed error, by validationMode */
    change: (value: unknown, cancelPending?: boolean) => void;
    /** Runs the full check now */
    commit: (value: unknown, revalidate?: boolean) => Promise<void>;
  };

  export const FIELD = Symbol.for("stylebase.field");

  /** data-disabled, data-touched, data-dirty, data-filled, data-focused, and data-valid or data-invalid once checked */
  export function stateAttrs(state: FieldState) {
    const on = (value: boolean) => (value ? "" : undefined);
    return {
      "data-disabled": on(state.disabled),
      "data-touched": on(state.touched),
      "data-dirty": on(state.dirty),
      "data-valid": on(state.valid === true),
      "data-invalid": on(state.valid === false),
      "data-filled": on(state.filled),
      "data-focused": on(state.focused),
    };
  }

  export type FieldProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** The name sent with the form – it wins over a name on the control */
    name?: string;
    /** Marks the field invalid, e.g. when a server or form library owns the errors */
    invalid?: boolean;
    /** Your own check: return an error message to fail, or nothing to pass */
    validate?: FieldValidate;
    /** When the check runs. onSubmit (the default) checks on Enter and through validate() */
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
</script>

<script lang="ts">
  import { cn } from "cn";
  import { setContext, untrack } from "svelte";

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
    ...rest
  }: FieldProps = $props();

  const autoId = $props.id();
  const defaultControlId = `base-ui-${autoId}`;

  let touchedState = $state(false);
  let dirtyState = $state(false);
  let filled = $state(false);
  let focused = $state(false);
  const dirty = $derived(dirtyProp ?? dirtyState);
  const touched = $derived(touchedProp ?? touchedState);
  // Whether the value was ever changed – only then does a missing required value count as an error
  let markedDirty = untrack(() => dirty);
  $effect.pre(() => {
    if (dirtyProp !== undefined) markedDirty = dirtyProp;
  });

  let validity = $state.raw<FieldValidity>({
    state: DEFAULT_VALIDITY,
    error: "",
    errors: [],
    value: null,
    initialValue: null,
  });
  const invalid = $derived(invalidProp === true);
  // The invalid prop keeps the field invalid even while disabled; the field's own checks don't run then
  const valid = $derived(invalid ? false : disabled ? null : validity.state.valid);
  const fieldState: FieldState = $derived({
    disabled,
    touched,
    dirty,
    valid,
    filled,
    focused,
  });

  function setDirty(value: boolean) {
    if (dirtyProp !== undefined) return;
    if (value) markedDirty = true;
    dirtyState = value;
  }
  function setTouched(value: boolean) {
    if (touchedProp === undefined) touchedState = value;
  }

  /* ---------- Validation ---------- */

  const keys = Object.keys(DEFAULT_VALIDITY) as ValidityKey[];
  let input: HTMLInputElement | null = null;
  let registration: { value: string | undefined } | null = null;
  let activeSource: symbol | null = null;
  let initialCaptured = false;
  let commitId = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The message this field put on the control, and the one it replaced
  let custom: [HTMLInputElement, string, string] | null = null;

  const makeState = (customError: boolean) => ({
    ...DEFAULT_VALIDITY,
    valid: !customError,
    customError,
  });
  const nativeErrors = (el: HTMLInputElement | null) =>
    el && el.validationMessage ? [el.validationMessage] : [];
  const validateOnChange = () => validationMode === "onChange";

  function nativeState(el: HTMLInputElement) {
    const next = { ...DEFAULT_VALIDITY };
    for (const key of keys) next[key] = el.validity[key];
    let onlyMissing = false;
    for (const key of keys) {
      if (key === "valid") continue;
      if (key === "valueMissing" && next[key]) onlyMissing = true;
      else if (next[key]) return next;
    }
    // A missing required value only counts once the value was changed, to keep the noise down
    if (onlyMissing && !markedDirty) {
      next.valid = true;
      next.valueMissing = false;
    }
    return next;
  }

  function setCustomValidity(el: HTMLInputElement, message: string) {
    // Never put a native message back as a custom one
    const displaced = el.validity.customError ? el.validationMessage : "";
    const owned = message.replace(/\r\n?/g, "\n");
    el.setCustomValidity(owned);
    custom = [el, owned, displaced];
  }
  function clearCustomValidity() {
    const record = custom;
    custom = null;
    if (record && (!record[0].willValidate || record[0].validationMessage === record[1]))
      record[0].setCustomValidity(record[2]);
  }

  async function commit(value: unknown, revalidate = false) {
    const id = ++commitId;
    const publish = (next: typeof DEFAULT_VALIDITY, messages: string[]) => {
      const errors = next.valid === false ? messages : [];
      validity = {
        value,
        state: next,
        error: errors[0] ?? "",
        errors,
        initialValue: validity.initialValue,
      };
    };
    let el = input;
    const refresh = () => {
      el = input;
      return el?.willValidate ? nativeState(el) : makeState(false);
    };

    if (revalidate) {
      if (fieldState.valid !== false || !el) return;
      if (!el.validity.valueMissing) {
        // The required value is there now – the field is fine until the next full check (blur, Enter, validate())
        clearCustomValidity();
        const foreign = input?.validity.customError ? nativeErrors(input) : [];
        publish(makeState(foreign.length > 0), foreign);
        return;
      }
      // Other native errors wait for the next full check
      for (const key of keys)
        if (key !== "valid" && key !== "valueMissing" && key !== "customError" && el.validity[key])
          return;
    }
    clearTimeout(timer);
    // Don't read this field's own earlier message back as a native one
    clearCustomValidity();
    let next = refresh();
    let errors = nativeErrors(el);

    // The browser's rules come first, except while checking on every change
    if (errors.length === 0 || validateOnChange()) {
      const out = validateProp ? validateProp(value, {}) : null;
      let result: FieldResult;
      if (out && typeof out === "object" && "then" in out) {
        // While the check runs the field is neither valid nor invalid – unless the browser already said invalid
        if (next.valid === false) publish(next, errors);
        else if (validationMode === "onSubmit" || !validity.state.customError) {
          next.valid = null;
          publish(next, errors);
        }
        result = await out;
        if (id !== commitId) return;
        next = refresh();
      } else result = out as FieldResult;

      errors = result ? ([] as string[]).concat(result).filter(Boolean) : [];
      if (errors.length) {
        next.valid = false;
        next.customError = true;
        if (el?.willValidate) setCustomValidity(el, errors.join("\n"));
      } else errors = nativeErrors(el);
    }
    publish(next, errors);
  }

  function change(value: unknown, cancelPending = false) {
    clearTimeout(timer);
    commitId++;
    if (cancelPending) return;
    const onChange = validateOnChange();
    if (onChange && value !== "" && validationDebounceTime)
      timer = setTimeout(() => commit(value), validationDebounceTime);
    else commit(value, !onChange);
  }

  /** Runs the check now, e.g. before you send the form yourself (React's actionsRef.validate) */
  export function validate() {
    markedDirty = true;
    commit(registration ? (registration.value ?? input?.value) : validity.value);
  }

  /* ---------- Ids ---------- */

  // The ids that controls with their own id claimed, in the order they claimed them
  let controlIds: [source: symbol, id: string][] = [];
  let explicitControlId = $state<string>();
  let labelId = $state<string>();
  let messageIds = $state.raw<string[]>([]);

  setContext<FieldContext>(FIELD, {
    get state() {
      return fieldState;
    },
    get validity() {
      return validity;
    },
    get name() {
      return name;
    },
    get disabled() {
      return disabled;
    },
    get validationMode() {
      return validationMode;
    },
    get controlId() {
      return explicitControlId ?? defaultControlId;
    },
    get labelId() {
      return labelId;
    },
    get messageIds() {
      return messageIds;
    },
    setLabelId(id) {
      labelId = id;
    },
    registerControlId(source, id) {
      controlIds = controlIds.filter(([own]) => own !== source);
      if (id !== undefined) controlIds.push([source, id]);
      // Keep the current id while it is still registered
      const ids = controlIds.map(([, own]) => own);
      explicitControlId = explicitControlId && ids.includes(explicitControlId) ? explicitControlId : ids[0];
    },
    addMessage(id) {
      messageIds = [...messageIds, id];
      return () => {
        messageIds = messageIds.filter((m) => m !== id);
      };
    },
    setDirty,
    setTouched,
    setFilled(value) {
      filled = value;
    },
    setFocused(value) {
      focused = value;
    },
    setInput(el) {
      input = el;
    },
    registerControl(source, next) {
      if (!next) {
        if (activeSource === source) {
          activeSource = null;
          change(undefined, true);
          registration = null;
        }
        return;
      }
      // Drop work owned by a replaced control
      if (activeSource && activeSource !== source) change(undefined, true);
      activeSource = source;
      registration = next;
      // The baseline for "changed" is taken once, from the first control
      if (!initialCaptured) {
        initialCaptured = true;
        const initialValue = next.value ?? input?.value;
        if (validity.initialValue !== initialValue) validity = { ...validity, initialValue };
      }
    },
    change,
    commit,
  });
</script>

<div
  data-slot="field"
  bind:this={ref}
  class={cn(
    "group/field flex min-w-0 flex-col gap-1.5 text-[13px] leading-5 data-disabled:opacity-55",
    className
  )}
  {...rest}
  {...stateAttrs(fieldState)}
>
  {@render children?.()}
</div>
