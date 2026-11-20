<!--
  ComboboxChips – the box that holds the chips and ComboboxChipsInput, in place of ComboboxInput when multiple.
  The list opens under the whole box. bind:ref and useComboboxAnchor still work for an anchor of your own.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxChipsProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** The box element, to anchor the list to */
    ref?: HTMLElement | null;
    children?: import("svelte").Snippet;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { ComboboxChips } from "@ui-sdk/svelte/combobox";

  let { class: className, ref = $bindable(null), children, ...rest }: ComboboxChipsProps = $props();
</script>

<ComboboxChips
  class={cn(
    "flex min-h-8 w-full flex-wrap items-center gap-1 rounded-lg bg-surface px-1 py-[3px] text-[13px] shadow-card transition-shadow focus-within:shadow-card-focus hover:shadow-card-hover pointer-coarse:gap-x-2 pointer-coarse:gap-y-4 has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]",
    className
  )}
  {...rest}
>
  {#snippet render({ props, children: inside, state })}
    <div {...props} bind:this={ref}>{@render inside?.(state)}</div>
  {/snippet}
  {@render children?.()}
</ComboboxChips>
