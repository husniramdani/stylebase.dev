<!--
  ComboboxGroup – a labelled group of items. Give it the group's items to render them with ComboboxCollection.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxGroupProps = HTMLAttributes<HTMLDivElement> & {
    /** This group's items, for ComboboxCollection inside it */
    items?: readonly unknown[];
    /** The group element */
    ref?: HTMLElement | null;
  };
</script>

<script lang="ts">
  import { GroupState, setGroup } from "./combobox.svelte";

  let { items, ref = $bindable(null), children, ...rest }: ComboboxGroupProps = $props();

  const group = setGroup(new GroupState(() => items));
</script>

<div bind:this={ref} role="group" aria-labelledby={group.labelId} data-slot="combobox-group" {...rest}>
  {@render children?.()}
</div>
