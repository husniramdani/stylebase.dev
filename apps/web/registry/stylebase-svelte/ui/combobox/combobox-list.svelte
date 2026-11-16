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
  import { ComboboxList, type ComboboxContentState } from "@ui-sdk/svelte/combobox";
  import type { DataGroup } from "./combobox.svelte";

  let { class: className, children, ref = $bindable(null), ...rest }: ComboboxListProps = $props();

  // A data entry back to what was passed in: the item, or the group with only its matching items
  const source = (entry: ComboboxContentState["items"][number]) =>
    typeof entry === "object" && "type" in entry && entry.type === "group"
      ? { ...(entry as DataGroup).source, items: (entry as DataGroup).items.map((item) => item.value) }
      : typeof entry === "object" && "value" in entry
        ? entry.value
        : entry;
</script>

<ComboboxList
  class={cn(
    "max-h-[min(18rem,var(--list-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1 empty:p-0",
    className
  )}
  {...rest}
>
  {#snippet render({ props, state })}
    <div {...props} bind:this={ref}>
      {#if state.items}
        {#each state.items as entry, index (entry)}{@render children?.(source(entry) as never, index)}{/each}
      {:else}
        {@render children?.(undefined as never, 0)}
      {/if}
    </div>
  {/snippet}
</ComboboxList>
