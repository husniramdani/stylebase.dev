<!--
  ComboboxInput – the text field in its box, with an optional × that clears the value and the chevron that opens
  the list. class goes on the box, so use it to set the width; input attributes go to the text field.
-->
<script lang="ts" module>
  import type { HTMLInputAttributes } from "svelte/elements";

  export type ComboboxInputProps = Omit<HTMLInputAttributes, "value" | "children"> & {
    /** Shows the chevron button that opens the list */
    showTrigger?: boolean;
    /** Shows an × button, labeled "Clear", that clears the value */
    showClear?: boolean;
    /** The <input> element */
    ref?: HTMLInputElement | null;
  };

  export const iconButton =
    "grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius)-2px)] text-muted transition-colors outline-none hover:bg-subtle hover:text-main focus-visible:outline-2 focus-visible:outline-focus disabled:pointer-events-none data-disabled:pointer-events-none [&_svg]:size-4";
</script>

<script lang="ts">
  import { cn } from "cn";
  import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
  import XIcon from "@lucide/svelte/icons/x";
  import { ComboboxClear, ComboboxInput, ComboboxTrigger } from "@ui-sdk/svelte/combobox";
  import { useCombobox } from "./combobox.svelte";

  let {
    class: className,
    disabled = false,
    showTrigger = true,
    showClear = false,
    ref = $bindable(null),
    id,
    onkeydown,
    ...rest
  }: ComboboxInputProps = $props();

  const root = useCombobox();
  let group = $state<HTMLElement | null>(null);
  $effect(() => {
    root.groupEl = group;
  });
  $effect.pre(() => {
    root.inputDisabled = !!disabled;
  });
</script>

<div
  bind:this={group}
  role="group"
  data-slot="combobox-input-group"
  class={cn(
    "flex h-8 w-full min-w-0 items-center gap-0.5 rounded-lg bg-surface pr-1 shadow-card pointer-coarse:h-9.5 transition-[box-shadow,background-color] hover:shadow-card-hover has-focus-visible:shadow-card-focus has-disabled:cursor-not-allowed has-disabled:bg-subtle has-disabled:not-group-data-disabled/field:opacity-55 has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]",
    className
  )}
>
  <ComboboxInput
    id={id ?? root.id}
    class="h-full min-w-0 flex-1 bg-transparent pl-2.5 text-[13px] text-main outline-none placeholder:text-placeholder disabled:cursor-not-allowed pointer-coarse:text-base"
    {...rest}
    onkeydown={(event: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
      onkeydown?.(event);
      root.clearOnEscape(event);
    }}
  >
    {#snippet render({ props })}
      <input {...props} bind:this={ref} />
    {/snippet}
  </ComboboxInput>
  {#if showClear}
    <ComboboxClear aria-label="Clear" class={iconButton}>
      <XIcon />
    </ComboboxClear>
  {/if}
  {#if showTrigger}
    <ComboboxTrigger class={cn(iconButton, "[&_svg]:transition-transform data-open:[&_svg]:rotate-180")}>
      <ChevronDownIcon />
    </ComboboxTrigger>
  {/if}
</div>
