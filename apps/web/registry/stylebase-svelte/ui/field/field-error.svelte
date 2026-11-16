<!--
  FieldError – the error under the control. It shows while the field is invalid – or, with match, for one failed rule
  (match="valueMissing") or always (match). Leave it empty for the browser's message or the one from validate.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import type { ValidityKey } from "./field.svelte";

  export type FieldErrorProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** true always shows it; a ValidityState key shows it only when that rule failed */
    match?: boolean | ValidityKey;
    /** The <div>, for focus or measuring */
    ref?: HTMLDivElement | null;
    /** The message; leave it out for the browser's message or the one from validate */
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { FieldError as FieldErrorPrimitive } from "@ui-sdk/svelte/field";
  import { cn } from "cn";
  import { getContext } from "svelte";

  import { FIELD_EXTRA, type FieldExtra } from "./field.svelte";

  let { match, class: className, ref = $bindable(null), children, ...rest }: FieldErrorProps = $props();

  const extra = getContext<FieldExtra | undefined>(FIELD_EXTRA);

  // A rule named in match is read from the check the field showed; UI SDK reads it only for checks it showed
  const shownMatch = $derived(
    typeof match === "string" && extra?.failed ? Boolean(extra.failed[match]) : match
  );
  // validate can return several messages: they show as a list
  const lines = (message: string) => message.split("\n").filter(Boolean);
</script>

<FieldErrorPrimitive
  match={shownMatch}
  data-slot="field-error"
  {...extra?.attrs}
  {...rest}
  class={cn("text-xs text-danger", className)}
>
  {#snippet render({ props, state })}
    <div bind:this={ref} {...props}>
      {#if children}
        {@render children()}
      {:else if lines(state.message).length > 1}
        <ul>
          {#each lines(state.message) as line (line)}<li>{line}</li>{/each}
        </ul>
      {:else}
        {state.message}
      {/if}
    </div>
  {/snippet}
</FieldErrorPrimitive>
