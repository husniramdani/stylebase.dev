<!--
  FieldLabel – a native <label> tied to the field's control: clicking it focuses the control, and the control
  names it in aria-labelledby.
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
  import { cn } from "cn";
  import { getContext } from "svelte";

  import { FIELD, stateAttrs, type FieldContext } from "./field.svelte";

  let {
    id: idProp,
    class: className,
    onmousedown,
    ref = $bindable(null),
    children,
    ...rest
  }: FieldLabelProps = $props();

  const field = getContext<FieldContext | undefined>(FIELD);
  const autoId = $props.id();
  const id = $derived(idProp ?? `base-ui-${autoId}`);

  $effect(() => {
    if (!field) return;
    const current = id;
    field.setLabelId(current);
    return () => {
      if (field.labelId === current) field.setLabelId(undefined);
    };
  });

  // A double click doesn't select the label's text
  function onMouseDown(event: MouseEvent & { currentTarget: EventTarget & HTMLLabelElement }) {
    onmousedown?.(event);
    if ((event.target as Element | null)?.closest?.("button,input,select,textarea")) return;
    if (!event.defaultPrevented && event.detail > 1) event.preventDefault();
  }
</script>

<label
  data-slot="field-label"
  bind:this={ref}
  {id}
  for={field?.controlId}
  class={cn("flex items-baseline gap-1.5 font-medium text-ink", className)}
  {...rest}
  {...field ? stateAttrs(field.state) : {}}
  onmousedown={onMouseDown}
>
  {@render children?.()}
</label>
