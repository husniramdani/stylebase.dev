<!--
  FieldError – the error under the control. It shows while the field is invalid – or, with match, for one failed rule
  (match="valueMissing") or always (match). Leave it empty for the browser's message or the one from validate.
  It sets data-starting-style for a frame as it appears and data-ending-style until its exit animation is done,
  so you can add a fade with your own classes.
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
  import { cn } from "cn";
  import { getContext, untrack } from "svelte";

  import { FIELD, stateAttrs, type FieldContext } from "./field.svelte";

  let {
    match,
    id: idProp,
    class: className,
    ref = $bindable(null),
    children,
    ...rest
  }: FieldErrorProps = $props();

  const field = getContext<FieldContext | undefined>(FIELD);
  const autoId = $props.id();
  const id = $derived(idProp ?? `base-ui-${autoId}`);

  const rendered = $derived.by(() => {
    if (match === true) return true;
    if (!field || field.state.disabled) return false;
    if (typeof match === "string") return Boolean(field.validity.state[match]);
    return field.validity.state.valid === false;
  });

  // One message, or a list when the check returned several. While hiding, the last one shown stays
  const error = $derived.by((): string | string[] => {
    const validity = field?.validity;
    if (!validity) return "";
    return validity.errors.length > 1 ? validity.errors : validity.error;
  });
  let last = $state<string | string[]>(untrack(() => (rendered ? error : "")));
  $effect.pre(() => {
    if (rendered) last = error;
  });
  const message = $derived(rendered ? error : last);

  // data-starting-style for a frame after it appears, data-ending-style until its exit animation is done
  let mounted = $state(untrack(() => rendered));
  let transition = $state<"starting" | "ending">();
  $effect.pre(() => {
    const open = rendered;
    untrack(() => {
      if (open && !mounted) {
        mounted = true;
        transition = "starting";
      } else if (!open && mounted && transition !== "ending") transition = "ending";
    });
  });
  $effect(() => {
    if (!rendered || transition === undefined) return;
    const frame = requestAnimationFrame(() => (transition = undefined));
    return () => cancelAnimationFrame(frame);
  });
  $effect(() => {
    if (rendered || !mounted) return;
    let cancelled = false;
    const frame = requestAnimationFrame(async () => {
      const finite = (ref?.getAnimations() ?? []).filter(
        (animation) => animation.effect?.getComputedTiming().iterations !== Infinity
      );
      await Promise.all(finite.map((animation) => animation.finished.catch(() => {})));
      if (cancelled || untrack(() => rendered)) return;
      mounted = false;
      transition = undefined;
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  });

  // The control lists this id in aria-describedby while the error shows
  $effect(() => {
    const current = id;
    if (rendered && field) return untrack(() => field.addMessage(current));
  });
</script>

{#if mounted}
  <div
    data-slot="field-error"
    bind:this={ref}
    {id}
    class={cn("text-xs text-danger", className)}
    {...rest}
    {...field ? stateAttrs(field.state) : {}}
    data-starting-style={transition === "starting" ? "" : undefined}
    data-ending-style={transition === "ending" ? "" : undefined}
  >
    {#if children}
      {@render children()}
    {:else if Array.isArray(message)}
      <ul>
        {#each message as item (item)}
          <li>{item}</li>
        {/each}
      </ul>
    {:else}
      {message}
    {/if}
  </div>
{/if}
