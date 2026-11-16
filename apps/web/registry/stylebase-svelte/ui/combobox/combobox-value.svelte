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
  import { ComboboxValue } from "@ui-sdk/svelte/combobox";

  let { children: content, placeholder }: ComboboxValueProps = $props();
</script>

<ComboboxValue>
  {#snippet children(state)}
    {#if content}
      {@render content(state.value as never)}
    {:else if !state.label && placeholder != null}
      {placeholder}
    {:else}
      {state.label}
    {/if}
  {/snippet}
</ComboboxValue>
