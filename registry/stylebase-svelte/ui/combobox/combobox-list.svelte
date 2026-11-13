<!--
  ComboboxList – the listbox inside ComboboxContent. When the Combobox has items, its children snippet runs once for
  each item that matches what the user typed ({#snippet children(item)}); without items it renders as written.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxListProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** One ComboboxItem per matching item: {#snippet children(item, index)} */
    children?: Snippet<[item: never, index: number]>;
    /** The listbox element */
    ref?: HTMLElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { useCombobox } from "./combobox.svelte";

  let { class: className, children, ref = $bindable(null), onkeydown, ...rest }: ComboboxListProps = $props();

  const root = useCombobox();
  const id = $props.id();
  $effect(() => {
    root.listId = id;
    return () => {
      if (root.listId === id) root.listId = undefined;
    };
  });
</script>

<div
  bind:this={ref}
  role="listbox"
  tabindex={-1}
  {id}
  aria-multiselectable={root.multiple ? "true" : undefined}
  data-slot="combobox-list"
  data-empty={root.listEmpty ? "" : undefined}
  class={cn(
    "max-h-[min(18rem,var(--available-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:p-0",
    className
  )}
  {...rest}
  onkeydown={(event) => {
    onkeydown?.(event);
    if (root.disabled || event.key !== "Enter" || root.activeIndex == null) return;
    event.preventDefault();
    event.stopPropagation();
    root.options[root.activeIndex]?.el.click();
  }}
>
  {#if root.hasItems}
    {#each root.filteredItems as item, index (item)}
      {@render children?.(item as never, index)}
    {/each}
  {:else}
    {@render children?.(undefined as never, 0)}
  {/if}
</div>
