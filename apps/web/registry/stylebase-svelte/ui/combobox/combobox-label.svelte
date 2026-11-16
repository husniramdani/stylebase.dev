<!--
  ComboboxLabel – the label of a ComboboxGroup. It names the group for screen readers.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxLabelProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: import("svelte").Snippet;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { ComboboxGroupLabel } from "@ui-sdk/svelte/combobox";

  let { class: className, children, ...rest }: ComboboxLabelProps = $props();
</script>

<ComboboxGroupLabel data-slot="combobox-label" class={cn("px-2 pt-1.5 pb-1 text-xs text-muted", className)} {...rest}>
  {@render children?.()}
</ComboboxGroupLabel>
