<!--
  ComboboxInput – the text field in its box, with an optional × that clears the value and the chevron that opens
  the list. class goes on the box, so use it to set the width; input attributes go to the text field.
-->
<script lang="ts" module>
  import type { HTMLInputAttributes } from "svelte/elements";

  export type ComboboxInputProps = Omit<HTMLInputAttributes, "value" | "children"> & {
    /** Shows the chevron button that opens the list */
    showTrigger?: boolean;
    /** Shows an × button, labeled "Clear", that clears the value */
    showClear?: boolean;
    /** The <input> element */
    ref?: HTMLInputElement | null;
  };

  export const iconButton =
    "grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius)-2px)] text-muted transition-colors outline-none hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-focus disabled:pointer-events-none [&_svg]:size-4";
</script>

<script lang="ts">
  import { cn } from "cn";
  import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
  import XIcon from "@lucide/svelte/icons/x";
  import { hiddenAbsolute, useCombobox } from "./combobox.svelte";

  let {
    class: className,
    disabled: disabledProp = false,
    showTrigger = true,
    showClear = false,
    ref = $bindable(null),
    onmousedown,
    oninput,
    onkeydown,
    onblur,
    ...rest
  }: ComboboxInputProps = $props();

  const root = useCombobox();
  const disabled = $derived(root.disabled || !!disabledProp);
  const placeholder = $derived(root.hasSelectedValue ? undefined : "");

  $effect(() => {
    root.inputEl = ref;
    return () => {
      if (root.inputEl === ref) root.inputEl = null;
    };
  });
  let group = $state<HTMLElement | null>(null);
  $effect(() => {
    root.inputGroupEl = group;
  });
  let trigger = $state<HTMLElement | null>(null);
  $effect(() => {
    root.triggerEl = trigger;
  });
  let clear = $state<HTMLElement | null>(null);
  $effect(() => {
    root.clearEl = clear;
  });
  let dismiss = $state<HTMLElement | null>(null);
  $effect(() => {
    root.startDismissEl = dismiss;
  });

  // The × shows while there is a value, and stays until its exit animation ends
  const clearVisible = $derived(root.hasSelectedValue);
</script>

<div
  bind:this={group}
  role="group"
  data-slot="combobox-input-group"
  data-placeholder={placeholder}
  data-disabled={root.disabled ? "" : undefined}
  {...root.triggerData}
  class={cn(
    "flex h-8 w-full min-w-0 items-center gap-0.5 rounded-lg bg-surface pr-1 shadow-card transition-[box-shadow,background-color] hover:shadow-card-hover has-focus-visible:shadow-card-focus has-disabled:cursor-not-allowed has-disabled:bg-subtle has-disabled:opacity-55 has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]",
    className
  )}
  onmousedown={(event) => root.pressBox(event, (target) => !!root.chipsEl?.contains(target))}
>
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
    data-slot="combobox-input"
    class="h-full min-w-0 flex-1 bg-transparent pl-2.5 text-[13px] text-ink outline-none placeholder:text-placeholder disabled:cursor-not-allowed pointer-coarse:text-base"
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
      root.onKeyDown(event, disabled, false);
    }}
    onblur={(event) => {
      onblur?.(event);
      root.onBlur(event);
    }}
  />
  {#if showClear && clearVisible}
    <button
      bind:this={clear}
      type="button"
      tabindex={-1}
      data-slot="combobox-clear"
      aria-label="Clear"
      {disabled}
      data-disabled={disabled ? "" : undefined}
      data-visible=""
      data-popup-open={root.open ? "" : undefined}
      class={iconButton}
      onmousedown={(event) => event.preventDefault()}
      onclick={(event) => {
        if (!disabled) root.clear(event);
      }}
    >
      <XIcon />
    </button>
  {/if}
  {#if showTrigger}
    <button
      bind:this={trigger}
      type="button"
      tabindex={-1}
      aria-expanded={root.open ? "true" : "false"}
      aria-haspopup="listbox"
      aria-controls={root.open ? root.listId : undefined}
      data-slot="combobox-trigger"
      data-placeholder={placeholder}
      {disabled}
      data-disabled={disabled ? "" : undefined}
      {...root.triggerData}
      class={cn(iconButton, "[&_svg]:transition-transform data-popup-open:[&_svg]:rotate-180")}
      onmousedown={(event) => root.triggerMouseDown(event, disabled)}
      onkeydown={(event) => root.triggerKeyDown(event)}
    >
      <ChevronDownIcon />
    </button>
  {/if}
</div>
