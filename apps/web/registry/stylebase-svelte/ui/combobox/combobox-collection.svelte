<!--
  ComboboxCollection – inside a ComboboxGroup, runs its snippet for each of the group's matching items. Renders no
  element of its own.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  export type ComboboxCollectionProps = {
    /** One ComboboxItem per item: {#snippet children(item, index)} */
    children: Snippet<[item: never, index: number]>;
  };
</script>

<script lang="ts">
  import { useGroup } from "./combobox.svelte";

  let { children }: ComboboxCollectionProps = $props();

  const group = useGroup();
  const items = $derived(group?.() ?? []);
</script>

{#each items as item, index (item)}
  {@render children(item as never, index)}
{/each}
