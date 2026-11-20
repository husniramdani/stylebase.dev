<!--
  ComboboxChip – one chosen value in ComboboxChips, with an × that removes it. Render one per value and pass it as
  value. Arrow keys move between chips, Backspace or Delete removes the focused one.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxChipProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** The value this chip stands for */
    value: unknown;
    /** Shows the × button that removes the chip */
    showRemove?: boolean;
    /** The chip element */
    ref?: HTMLElement | null;
    children?: import("svelte").Snippet;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import XIcon from "@lucide/svelte/icons/x";
  import { ComboboxChip, ComboboxChipRemove } from "@ui-sdk/svelte/combobox";

  let { class: className, value, showRemove = true, ref = $bindable(null), children, ...rest }: ComboboxChipProps =
    $props();
</script>

<ComboboxChip
  {value}
  class={cn(
    "flex h-6 max-w-full items-center gap-1 rounded-sm pointer-coarse:h-8 bg-[color-mix(in_srgb,var(--sui-main)_4.5%,transparent)] pl-2 text-[12.5px] whitespace-nowrap text-main shadow-[inset_0_0_0_0.5px_var(--sui-border)] outline-none not-has-data-[slot=combobox-chip-remove]:pr-2 has-disabled:pointer-events-none has-disabled:opacity-50 focus-visible:bg-[color-mix(in_srgb,var(--sui-main)_10%,transparent)] data-highlighted:bg-[color-mix(in_srgb,var(--sui-main)_10%,transparent)]",
    className
  )}
  {...rest}
>
  {#snippet render({ props, state })}
    <div {...props} bind:this={ref}>
      {#if children}{@render children()}{:else}{state.label}{/if}
      {#if showRemove}
        <ComboboxChipRemove
          aria-label={`Remove ${state.label}`}
          class="mr-0.5 grid size-[18px] place-items-center rounded-[4px] text-muted transition-colors hover:bg-[color-mix(in_srgb,var(--sui-main)_10%,transparent)] hover:text-main pointer-coarse:mr-[3px] pointer-coarse:size-[26px] [&_svg]:size-3"
        >
          <XIcon />
        </ComboboxChipRemove>
      {/if}
    </div>
  {/snippet}
</ComboboxChip>
