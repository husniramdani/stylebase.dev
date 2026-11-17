<!--
  ComboboxCollection – runs its snippet for each matching item: inside a ComboboxGroup with items, that group's
  items; otherwise the Combobox's filtered items. Renders no element of its own.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  export type ComboboxCollectionProps = {
    /** One ComboboxItem per item: {#snippet children(item, index)} */
    children: Snippet<[item: never, index: number]>;
  };
</script>

<script lang="ts">
  import { useCombobox, useGroup } from "./combobox.svelte";

  let { children }: ComboboxCollectionProps = $props();

  const root = useCombobox();
  const group = useGroup();
  const items = $derived(group?.items() ?? root.filteredItems);
</script>

{#each items as item, index (item)}
  {@render children(item as never, index)}
{/each}
