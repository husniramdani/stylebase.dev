<!--
  ComboboxChipsInput – the text field inside ComboboxChips. Backspace in it while empty removes the last chip, and
  ArrowLeft at its start moves focus to the last chip.
-->
<script lang="ts" module>
  import type { HTMLInputAttributes } from "svelte/elements";

  export type ComboboxChipsInputProps = Omit<HTMLInputAttributes, "value" | "children"> & {
    /** The <input> element */
    ref?: HTMLInputElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { ComboboxInput } from "@ui-sdk/svelte/combobox";
  import { useCombobox } from "./combobox.svelte";

  let { class: className, ref = $bindable(null), id, onkeydown, ...rest }: ComboboxChipsInputProps = $props();

  const root = useCombobox();
</script>

<ComboboxInput
  id={id ?? root.id}
  aria-labelledby={root.labelId}
  class={cn(
    "h-6 min-w-16 flex-1 bg-transparent px-1.5 text-[13px] outline-none placeholder:text-placeholder pointer-coarse:text-base",
    className
  )}
  {...rest}
  onkeydown={(event: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
    onkeydown?.(event);
    root.clearOnEscape(event);
  }}
>
  {#snippet render({ props })}
    <input {...props} data-slot="combobox-chip-input" bind:this={ref} />
  {/snippet}
</ComboboxInput>
