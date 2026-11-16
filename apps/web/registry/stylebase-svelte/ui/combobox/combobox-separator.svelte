<!--
  ComboboxSeparator – a hairline between items or groups.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxSeparatorProps = Omit<HTMLAttributes<HTMLDivElement>, "children">;
</script>

<script lang="ts">
  import { cn } from "cn";
  import { ComboboxSeparator } from "@ui-sdk/svelte/combobox";

  let { class: className, ...rest }: ComboboxSeparatorProps = $props();
</script>

<ComboboxSeparator class={cn("-mx-1 my-1 h-px bg-border", className)} {...rest} />
