<!--
  ComboboxValue – renders the current value. Give it a snippet that takes the value; with multiple, map the array
  to chips. Without one it shows the chosen item's text (with multiple, the texts joined by commas), or placeholder.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  export type ComboboxValueProps = {
    /** Renders the value: {#snippet children(value)} */
    children?: Snippet<[value: never]>;
    /** Shown while nothing is chosen */
    placeholder?: string;
  };
</script>

<script lang="ts">
  import { useCombobox } from "./combobox.svelte";

  let { children, placeholder }: ComboboxValueProps = $props();

  const root = useCombobox();
</script>

{#if children}
  {@render children(root.value as never)}
{:else if !root.hasSelectedValue && placeholder != null}
  {placeholder}
{:else if root.multiple}
  {root.values.map(root.label).join(", ")}
{:else}
  {root.label(root.value)}
{/if}
