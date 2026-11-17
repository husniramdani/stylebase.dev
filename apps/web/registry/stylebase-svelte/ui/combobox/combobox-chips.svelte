<!--
  ComboboxChips – the box that holds the chips and ComboboxChipsInput, in place of ComboboxInput when multiple.
  Pass its ref (bind:ref={anchor.current}, from useComboboxAnchor) to ComboboxContent as the anchor, so the list
  opens under the whole box. A toolbar while it holds chips, so screen readers stay in focus mode on arrow keys.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxChipsProps = HTMLAttributes<HTMLDivElement> & {
    /** The box element, to anchor the list to */
    ref?: HTMLElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { setInChips, useCombobox } from "./combobox.svelte";

  let { class: className, ref = $bindable(null), children, onmousedown, ...rest }: ComboboxChipsProps = $props();

  const root = useCombobox();
  setInChips();
  $effect(() => {
    root.chipsEl = ref;
  });
</script>

<div
  bind:this={ref}
  role={root.values.length > 0 ? "toolbar" : undefined}
  data-slot="combobox-chips"
  class={cn(
    "flex min-h-8 w-full flex-wrap items-center gap-1 rounded-lg bg-surface px-1 py-[3px] text-[13px] shadow-card transition-shadow focus-within:shadow-card-focus hover:shadow-card-hover has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]",
    className
  )}
  {...rest}
  onmousedown={(event) => {
    onmousedown?.(event);
    root.pressBox(event);
  }}
>
  {@render children?.()}
</div>
