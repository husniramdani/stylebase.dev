<!--
  ComboboxItem – one option in the list. Pass the item itself as value. The highlighted item gets a light fill,
  the chosen one medium weight and a check mark.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxItemProps = HTMLAttributes<HTMLDivElement> & {
    /** The value this item stands for. Pass the item itself. */
    value?: unknown;
    /** Grays the item out so it can't be picked */
    disabled?: boolean;
    /** The option element */
    ref?: HTMLElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import CheckIcon from "@lucide/svelte/icons/check";
  import { useCombobox } from "./combobox.svelte";

  let {
    class: className,
    value = null,
    disabled: disabledProp = false,
    ref = $bindable(null),
    children,
    onclick,
    onpointermove,
    onpointerleave,
    ...rest
  }: ComboboxItemProps = $props();

  const root = useCombobox();
  const disabled = $derived(root.disabled || disabledProp);
  $effect(() => {
    if (ref) return root.register(ref, value);
  });
  const index = $derived(root.indexOf(ref));
  const selected = $derived(root.isSelected(value));
  const highlighted = $derived(index !== -1 && root.activeIndex === index);
</script>

<div
  bind:this={ref}
  id={index !== -1 ? `${root.id}-${index}` : undefined}
  role="option"
  aria-selected={selected ? "true" : "false"}
  aria-disabled={disabled ? "true" : undefined}
  data-slot="combobox-item"
  data-selected={selected ? "" : undefined}
  data-highlighted={highlighted ? "" : undefined}
  data-disabled={disabled ? "" : undefined}
  class={cn(
    "relative flex min-h-8 w-full cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-[13px] outline-hidden select-none data-highlighted:bg-[color-mix(in_srgb,var(--sui-ink)_5%,transparent)] pointer-coarse:min-h-10 pointer-coarse:text-[15px] data-selected:font-medium data-disabled:pointer-events-none data-disabled:text-placeholder [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted",
    className
  )}
  {...rest}
  onpointerdowncapture={(event) => event.preventDefault()}
  onmousedown={(event) => event.preventDefault()}
  onpointermove={(event) => {
    onpointermove?.(event);
    if (event.pointerType !== "touch" && ref) root.itemPointerMove(ref);
  }}
  onpointerleave={(event) => {
    onpointerleave?.(event);
    root.itemPointerLeave();
  }}
  onclick={(event) => {
    onclick?.(event);
    if (!disabled) root.select(value, event);
  }}
>
  {@render children?.()}
  {#if selected}
    <span data-selected="" aria-hidden="true" class="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
      <CheckIcon class="pointer-events-none text-ink" />
    </span>
  {/if}
</div>
