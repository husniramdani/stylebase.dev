<!--
  FieldLabel – a native <label> tied to the field's control: clicking it focuses the control.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLLabelAttributes } from "svelte/elements";

  export type FieldLabelProps = Omit<HTMLLabelAttributes, "children"> & {
    /** The <label>, for focus or measuring */
    ref?: HTMLLabelElement | null;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { FieldLabel as FieldLabelPrimitive } from "@ui-sdk/svelte/field";
  import { cn } from "cn";
  import { getContext } from "svelte";

  import { FIELD_EXTRA, type FieldExtra } from "./field.svelte";

  let { class: className, onmousedown, ref = $bindable(null), children, ...rest }: FieldLabelProps = $props();

  const extra = getContext<FieldExtra | undefined>(FIELD_EXTRA);

  // A double click doesn't select the label's text
  function onMouseDown(event: MouseEvent & { currentTarget: EventTarget & HTMLLabelElement }) {
    onmousedown?.(event);
    if ((event.target as Element | null)?.closest?.("button,input,select,textarea")) return;
    if (!event.defaultPrevented && event.detail > 1) event.preventDefault();
  }
</script>

<FieldLabelPrimitive
  data-slot="field-label"
  {...extra?.attrs}
  {...rest}
  class={cn("flex items-baseline gap-1.5 font-medium text-main", className)}
  onmousedown={onMouseDown}
>
  {#snippet render({ props, children: content, state })}
    <label bind:this={ref} {...props}>{@render content?.(state)}</label>
  {/snippet}
  {@render children?.()}
</FieldLabelPrimitive>
