<!--
  ComboboxChipsInput – the text field inside ComboboxChips. Backspace in it while empty removes the last chip, and
  ArrowLeft at its start moves focus to the last chip.
-->
<script lang="ts" module>
  import type { HTMLInputAttributes } from "svelte/elements";

  export type ComboboxChipsInputProps = Omit<HTMLInputAttributes, "value" | "children"> & {
    /** The <input> element */
    ref?: HTMLInputElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { hiddenAbsolute, inChips, useCombobox } from "./combobox.svelte";

  let {
    class: className,
    disabled: disabledProp = false,
    ref = $bindable(null),
    onmousedown,
    oninput,
    onkeydown,
    onblur,
    ...rest
  }: ComboboxChipsInputProps = $props();

  const root = useCombobox();
  const chips = inChips();
  const disabled = $derived(root.disabled || !!disabledProp);

  $effect(() => {
    root.inputEl = ref;
    return () => {
      if (root.inputEl === ref) root.inputEl = null;
    };
  });
  let dismiss = $state<HTMLElement | null>(null);
  $effect(() => {
    root.startDismissEl = dismiss;
  });
</script>

{#if root.open}
  <!-- svelte-ignore a11y_interactive_supports_focus, a11y_click_events_have_key_events -->
<span
    bind:this={dismiss}
    role="button"
    aria-label="Dismiss"
    style={hiddenAbsolute}
    onclick={(event) => root.setOpen(false, { reason: "close-press", event })}
  ></span>
{/if}
<input
  bind:this={ref}
  {...root.inputAttrs(disabled)}
  data-slot="combobox-chip-input"
  class={cn(
    "h-6 min-w-16 flex-1 bg-transparent px-1.5 text-[13px] outline-none placeholder:text-placeholder pointer-coarse:text-base",
    className
  )}
  {...rest}
  value={root.inputValue}
  defaultValue={root.inputValue}
  onmousedown={(event) => {
    onmousedown?.(event);
    root.inputMouseDown(event, disabled);
  }}
  oninput={(event) => {
    oninput?.(event);
    root.onInput(event, disabled);
  }}
  onkeydown={(event) => {
    onkeydown?.(event);
    root.onKeyDown(event, disabled, chips);
  }}
  onblur={(event) => {
    onblur?.(event);
    root.onBlur(event);
  }}
/>
