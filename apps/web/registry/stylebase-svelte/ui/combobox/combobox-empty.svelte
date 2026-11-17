<!--
  ComboboxEmpty – the text shown when nothing matches. A polite live region, so the message is read out.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxEmptyProps = HTMLAttributes<HTMLDivElement> & {
    /** The live region element */
    ref?: HTMLElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { useCombobox } from "./combobox.svelte";

  let { class: className, ref = $bindable(null), children, ...rest }: ComboboxEmptyProps = $props();

  const root = useCombobox();
</script>

<div
  bind:this={ref}
  role="status"
  aria-live="polite"
  aria-atomic="true"
  data-slot="combobox-empty"
  class={cn(
    "hidden w-full justify-center py-2.5 text-center text-[13px] text-muted group-data-empty/combobox-content:flex",
    className
  )}
  {...rest}
>
  {#if root.listEmpty}{@render children?.()}{/if}
</div>
