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
  import { cn } from "cn";
  import { getContext, untrack } from "svelte";

  import { FIELD, stateAttrs, type FieldContext } from "./field.svelte";

  let {
    id: idProp,
    class: className,
    ref = $bindable(null),
    children,
    ...rest
  }: FieldDescriptionProps = $props();

  const field = getContext<FieldContext | undefined>(FIELD);
  const autoId = $props.id();
  const id = $derived(idProp ?? `base-ui-${autoId}`);

  // The control lists this id in aria-describedby
  $effect(() => {
    const current = id;
    if (field) return untrack(() => field.addMessage(current));
  });
</script>

<p
  data-slot="field-description"
  bind:this={ref}
  {id}
  class={cn("text-xs text-muted", className)}
  {...rest}
  {...field ? stateAttrs(field.state) : {}}
>
  {@render children?.()}
</p>
