<!--
  Input – a text field: card surface with a hairline edge that firms up on hover and focus. 28/32/36px.
  Inside a Field it takes the field's id, name, label, description and validation, and the same data-* states. On @ui-sdk/svelte.
  Use bind:value for two-way binding, or leave it unbound and set defaultValue.
-->
<script lang="ts" module>
  import { cva, type VariantProps } from "class-variance-authority";
  import type { HTMLInputAttributes } from "svelte/elements";

  export const inputVariants = cva(
    "w-full min-w-0 rounded-lg bg-surface text-[13px] text-main shadow-card transition-[box-shadow,background-color] outline-none file:mr-2 file:border-0 file:bg-transparent file:text-[13px] file:font-medium file:text-main placeholder:text-placeholder read-only:bg-subtle read-only:shadow-[0_0_0_0.5px_var(--sui-border)] hover:shadow-card-hover focus:shadow-card-focus disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-55 disabled:shadow-[0_0_0_0.5px_var(--sui-border)] aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)] pointer-coarse:text-base",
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

  /** What Input tells a surrounding Field – Field sets it under this key */
  const FIELD = Symbol.for("stylebase.field");
</script>

<script lang="ts">
  import { Input as InputPrimitive } from "@ui-sdk/svelte/input";
  import { cn } from "cn";
  import { getContext, untrack } from "svelte";

  let {
    size = "default",
    class: className,
    value = $bindable(),
    defaultValue,
    onValueChange,
    ref = $bindable(null),
    disabled,
    required,
    ...rest
  }: InputProps = $props();

  const field = getContext<{ valueChanged: (value: string) => void } | undefined>(FIELD);
  const serialized = $derived(value == null ? undefined : String(value));

  // A bound value set from outside fires no input event: the field hears of it here
  let previous = untrack(() => serialized);
  $effect(() => {
    const current = serialized;
    if (current === previous) return;
    previous = current;
    if (current !== undefined) untrack(() => field?.valueChanged(current));
  });
</script>

<InputPrimitive
  data-slot="input"
  data-size={size}
  {...rest}
  disabled={disabled ?? undefined}
  required={required ?? undefined}
  class={cn(inputVariants({ size }), className)}
  value={serialized}
  defaultValue={value === undefined && defaultValue !== undefined ? String(defaultValue) : undefined}
  onValueChange={(next: string, details: { event?: Event }) => {
    onValueChange?.(next, { reason: "none", event: details.event as Event });
    if (value !== undefined) value = next;
  }}
>
  <!-- A bound value also sets the value attribute, like React's -->
  {#snippet render({ props })}
    <input bind:this={ref} {...props} defaultValue={value !== undefined ? (serialized ?? "") : props.defaultValue} />
  {/snippet}
</InputPrimitive>
