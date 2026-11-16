<!--
  FieldDescription – a quiet line under the control; screen readers read it with the control (aria-describedby).
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  export type FieldDescriptionProps = Omit<HTMLAttributes<HTMLParagraphElement>, "children"> & {
    /** The <p>, for focus or measuring */
    ref?: HTMLParagraphElement | null;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { FieldDescription as FieldDescriptionPrimitive } from "@ui-sdk/svelte/field";
  import { cn } from "cn";
  import { getContext } from "svelte";

  import { FIELD_EXTRA, type FieldExtra } from "./field.svelte";

  let { class: className, ref = $bindable(null), children, ...rest }: FieldDescriptionProps = $props();

  const extra = getContext<FieldExtra | undefined>(FIELD_EXTRA);
</script>

<FieldDescriptionPrimitive
  data-slot="field-description"
  {...extra?.attrs}
  {...rest}
  class={cn("text-xs text-muted", className)}
>
  {#snippet render({ props, children: content, state })}
    <p bind:this={ref} {...props}>{@render content?.(state)}</p>
  {/snippet}
  {@render children?.()}
</FieldDescriptionPrimitive>
