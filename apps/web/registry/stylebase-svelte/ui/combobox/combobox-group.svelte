<!--
  ComboboxGroup – a labelled group of items. Give it the group's items to render them with ComboboxCollection.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxGroupProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** This group's items, for ComboboxCollection inside it */
    items?: readonly unknown[];
    children?: import("svelte").Snippet;
  };
</script>

<script lang="ts">
  import { ComboboxGroup } from "@ui-sdk/svelte/combobox";
  import { setGroup } from "./combobox.svelte";

  let { items, children, ...rest }: ComboboxGroupProps = $props();

  setGroup(() => items);
</script>

<ComboboxGroup {...rest}>
  {@render children?.()}
</ComboboxGroup>
