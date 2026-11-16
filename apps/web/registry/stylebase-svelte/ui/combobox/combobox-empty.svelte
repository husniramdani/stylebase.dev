<!--
  ComboboxEmpty – the text shown when nothing matches. Its message is announced when it appears.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxEmptyProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    children?: import("svelte").Snippet;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { ComboboxEmpty } from "@ui-sdk/svelte/combobox";

  let { class: className, children, ...rest }: ComboboxEmptyProps = $props();
</script>

<ComboboxEmpty
  class={cn("hidden w-full justify-center py-2.5 text-center text-[13px] text-muted data-empty:flex", className)}
  {...rest}
>
  {@render children?.()}
</ComboboxEmpty>
