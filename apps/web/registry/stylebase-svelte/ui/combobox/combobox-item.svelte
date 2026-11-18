<!--
  ComboboxItem – one option in the list. Pass the item itself as value. The highlighted item gets a light fill,
  the chosen one medium weight and a check mark.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxItemProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** The value this item stands for. Pass the item itself. */
    value?: unknown;
    /** Grays the item out so it can't be picked */
    disabled?: boolean;
    /** The option element */
    ref?: HTMLElement | null;
    children?: import("svelte").Snippet;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import CheckIcon from "@lucide/svelte/icons/check";
  import { ComboboxItem, ComboboxItemIndicator } from "@ui-sdk/svelte/combobox";
  import { useCombobox } from "./combobox.svelte";

  let { class: className, value = null, disabled, ref = $bindable(null), children, ...rest }: ComboboxItemProps =
    $props();

  const root = useCombobox();
</script>

<ComboboxItem
  {value}
  label={root.label(value)}
  {disabled}
  class={cn(
    "relative flex min-h-8 w-full cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-[13px] outline-hidden select-none data-highlighted:bg-[color-mix(in_srgb,var(--sui-main)_5%,transparent)] pointer-coarse:min-h-10 pointer-coarse:text-[15px] data-[selected]:font-medium data-disabled:pointer-events-none data-disabled:text-placeholder [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted",
    className
  )}
  {...rest}
>
  {#snippet render({ props, children: inside, state })}
    <div {...props} bind:this={ref}>{@render inside?.(state)}</div>
  {/snippet}
  {@render children?.()}
  <ComboboxItemIndicator class="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
    <CheckIcon class="pointer-events-none text-main" />
  </ComboboxItemIndicator>
</ComboboxItem>
