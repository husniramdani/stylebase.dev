<!--
  ComboboxLabel – the label of a ComboboxGroup. It names the group for screen readers and is hidden from them itself.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxLabelProps = HTMLAttributes<HTMLDivElement> & {
    /** The label element */
    ref?: HTMLElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { useGroup } from "./combobox.svelte";

  let { class: className, id: idProp, ref = $bindable(null), children, ...rest }: ComboboxLabelProps = $props();

  const uid = $props.id();
  const id = $derived(idProp ?? `base-ui-${uid}`);
  const group = useGroup();
  $effect(() => {
    if (!group) return;
    group.labelId = id;
    return () => {
      if (group.labelId === id) group.labelId = undefined;
    };
  });
</script>

<div bind:this={ref} {id} aria-hidden="true" data-slot="combobox-label" class={cn("px-2 pt-1.5 pb-1 text-xs text-muted", className)} {...rest}>
  {@render children?.()}
</div>
