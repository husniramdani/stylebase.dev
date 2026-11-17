<!--
  ComboboxSeparator – a hairline between items or groups.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxSeparatorProps = HTMLAttributes<HTMLDivElement> & {
    /** The separator element */
    ref?: HTMLElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "cn";

  let { class: className, ref = $bindable(null), ...rest }: ComboboxSeparatorProps = $props();
</script>

<div
  bind:this={ref}
  role="separator"
  aria-orientation="horizontal"
  data-orientation="horizontal"
  data-slot="combobox-separator"
  class={cn("-mx-1 my-1 h-px bg-border", className)}
  {...rest}
></div>
