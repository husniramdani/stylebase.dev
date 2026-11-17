<!--
  Input – a text field: card surface with a hairline edge that firms up on hover and focus. 28/32/36px.
  Inside a Field it takes the field's id, name, label, description and validation, and the same data-* states.
  Use bind:value for two-way binding, or leave it unbound and set defaultValue.
-->
<script lang="ts" module>
  import { cva, type VariantProps } from "class-variance-authority";
  import type { HTMLInputAttributes } from "svelte/elements";

  export const inputVariants = cva(
    "w-full min-w-0 rounded-lg bg-surface text-[13px] text-ink shadow-card transition-[box-shadow,background-color] outline-none file:mr-2 file:border-0 file:bg-transparent file:text-[13px] file:font-medium file:text-ink placeholder:text-placeholder read-only:bg-subtle read-only:shadow-[0_0_0_0.5px_var(--sui-border)] hover:shadow-card-hover focus:shadow-card-focus disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-55 disabled:shadow-[0_0_0_0.5px_var(--sui-border)] aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)] pointer-coarse:text-base",
    {
      variants: {
        size: {
          sm: "h-7 rounded-[calc(var(--radius)-1px)] px-2",
          default: "h-8 px-2.5",
          lg: "h-9 rounded-[calc(var(--radius)+1px)] px-3 text-sm",
        },
      },
      defaultVariants: {
        size: "default",
      },
    }
  );

  export type InputSize = NonNullable<VariantProps<typeof inputVariants>["size"]>;

  export type InputProps = Omit<HTMLInputAttributes, "size"> &
    VariantProps<typeof inputVariants> & {
      /** The text – use bind:value for two-way binding */
      value?: string | number | null;
      /** Starting text when unbound */
      defaultValue?: string | number;
      /** Called with the new text as the user types */
      onValueChange?: (value: string, details: { reason: "none"; event: Event }) => void;
      /** The <input>, for focus or measuring */
      ref?: HTMLInputElement | null;
    };

  type FieldState = {
    disabled: boolean;
    touched: boolean;
    dirty: boolean;
    valid: boolean | null;
    filled: boolean;
    focused: boolean;
  };

  /** The part of a surrounding Field that Input uses – Field sets it under this key */
  type FieldContext = {
    readonly state: FieldState;
    readonly validity: { initialValue: unknown };
    readonly name: string | undefined;
    readonly disabled: boolean;
    readonly validationMode: "onSubmit" | "onBlur" | "onChange";
    readonly controlId: string;
    readonly labelId: string | undefined;
    readonly messageIds: string[];
    registerControlId: (source: symbol, id: string | undefined) => void;
    setDirty: (value: boolean) => void;
    setTouched: (value: boolean) => void;
    setFilled: (value: boolean) => void;
    setFocused: (value: boolean) => void;
    setInput: (el: HTMLInputElement | null) => void;
    registerControl: (
      source: symbol,
      registration: { value: string | undefined } | undefined
    ) => void;
    change: (value: unknown, cancelPending?: boolean) => void;
    commit: (value: unknown, revalidate?: boolean) => Promise<void>;
  };

  const FIELD = Symbol.for("stylebase.field");
</script>

<script lang="ts">
  import { cn } from "cn";
  import { getContext, untrack } from "svelte";

  let {
    size = "default",
    class: className,
    id: idProp,
    name: nameProp,
    disabled: disabledProp = false,
    value = $bindable(),
    defaultValue,
    onValueChange,
    oninput,
    onfocus,
    onblur,
    onkeydown,
    "aria-describedby": describedBy,
    "aria-invalid": ariaInvalidProp,
    ref = $bindable(null),
    ...rest
  }: InputProps = $props();

  const field = getContext<FieldContext | undefined>(FIELD);
  const source = Symbol();
  const autoId = $props.id();

  const disabled = $derived(Boolean(field?.disabled || disabledProp));
  const name = $derived(field?.name ?? nameProp);
  const id = $derived(field ? field.controlId : (idProp ?? `base-ui-${autoId}`));
  // The DOM value is always a string, so "changed" compares the bound value as a string
  const controlled = $derived(value !== undefined);
  const serialized = $derived(value == null ? undefined : String(value));
  const state = $derived(field ? { ...field.state, disabled } : null);

  // aria-describedby: your own ids, then the field's description and shown error
  const describedByIds = $derived.by(() => {
    const ids = describedBy ? describedBy.split(" ") : [];
    if (field) ids.push(...field.messageIds);
    return [...new Set(ids)].join(" ") || undefined;
  });
  // An invalid field sets aria-invalid; otherwise your own aria-invalid stays
  const ariaInvalid = $derived(
    state && state.valid === false && !state.disabled ? true : ariaInvalidProp
  );
  const on = (flag: boolean) => (flag ? "" : undefined);

  // A bound value sets the value property, and like React the value attribute too; unbound, defaultValue sets both
  const valueAttrs = $derived(
    controlled
      ? { value, defaultValue: serialized ?? "" }
      : defaultValue !== undefined
        ? { defaultValue: String(defaultValue) }
        : {}
  );

  // The input the field reads the browser's rules from
  $effect(() => {
    if (!field) return;
    const el = ref;
    untrack(() => field.setInput(el));
    return () => untrack(() => field.setInput(null));
  });

  // A control with its own id gives it to the field, so the label points at it
  $effect(() => {
    if (!field || idProp == null) return;
    const current = idProp;
    untrack(() => field.registerControlId(source, current));
    return () => untrack(() => field.registerControlId(source, undefined));
  });

  // The field's value: a bound value, else whatever the input holds. A disabled control drops out
  $effect(() => {
    if (!field) return;
    const registration = disabled ? undefined : { value: serialized };
    untrack(() => field.registerControl(source, registration));
  });
  $effect(() => () => untrack(() => field?.registerControl(source, undefined)));

  // filled follows the bound value, or the input's own value when defaultValue changes
  $effect(() => {
    void defaultValue;
    const current = serialized ?? ref?.value;
    if (field && current !== undefined) untrack(() => field.setFilled(current !== ""));
  });

  // A bound value that changes – typed or set from outside – goes to the field's checks
  let previous = untrack(() => serialized);
  $effect(() => {
    const current = serialized;
    if (current === previous) return;
    previous = current;
    if (current === undefined || !field) return;
    untrack(() => {
      field.setDirty(current !== (field.validity.initialValue ?? ""));
      field.change(current);
    });
  });

  // Focus only counts for the field while this control holds it, and never while disabled
  let ownsFocus = false;
  function setFocused(focused: boolean) {
    if (focused ? !disabled : ownsFocus) {
      ownsFocus = focused;
      field?.setFocused(focused);
    }
  }
  // Disabling or removing a focused control moves focus away without a blur event, so let go here too
  $effect(() => {
    void disabled;
    untrack(() => {
      const root = ref?.getRootNode() as Document | ShadowRoot | undefined;
      if (ref && root?.activeElement === ref) setFocused(true);
    });
    return () => untrack(() => setFocused(false));
  });

  function handleInput(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
    oninput?.(event);
    const inputValue = event.currentTarget.value;
    onValueChange?.(inputValue, { reason: "none", event });
    if (controlled) {
      // The bound value carries the change; the field hears about it when it updates
      value = inputValue;
      return;
    }
    if (!field) return;
    // The field's change reads whether the value was ever changed, so mark dirty first
    field.setDirty(inputValue !== (field.validity.initialValue ?? ""));
    field.setFilled(inputValue !== "");
    if (!event.defaultPrevented) field.change(inputValue);
  }

  function handleFocus(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onfocus?.(event);
    setFocused(true);
  }

  function handleBlur(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onblur?.(event);
    if (!field) return;
    field.setTouched(true);
    setFocused(false);
    if (field.validationMode !== "onBlur") return;
    const inputValue = event.currentTarget.value;
    field.commit(inputValue);
    if (controlled) {
      // A blur handler can rewrite the bound value; a rewrite back to the starting value is a reset, not a change
      const el = event.currentTarget;
      queueMicrotask(() => {
        const next = el.value;
        if (next !== inputValue && next !== (field.validity.initialValue ?? "")) field.commit(next);
      });
    }
  }

  function handleKeydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) {
    onkeydown?.(event);
    if (!field || event.key !== "Enter") return;
    field.setTouched(true);
    field.commit(event.currentTarget.value);
  }
</script>

<input
  data-slot="input"
  data-size={size}
  bind:this={ref}
  class={cn(inputVariants({ size }), className)}
  {id}
  {disabled}
  {name}
  aria-labelledby={field?.labelId}
  {...valueAttrs}
  {...rest}
  aria-describedby={describedByIds}
  aria-invalid={ariaInvalid}
  data-disabled={on(disabled)}
  data-touched={on(Boolean(state?.touched))}
  data-dirty={on(Boolean(state?.dirty))}
  data-valid={on(state?.valid === true)}
  data-invalid={on(state?.valid === false)}
  data-filled={on(Boolean(state?.filled))}
  data-focused={on(Boolean(state?.focused))}
  oninput={handleInput}
  onfocus={handleFocus}
  onblur={handleBlur}
  onkeydown={handleKeydown}
/>
