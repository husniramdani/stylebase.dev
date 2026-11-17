<!--
  ComboboxChip – one chosen value in ComboboxChips, with an × that removes it. Render one per value, in value order.
  Arrow keys move between chips, Backspace or Delete removes the focused one.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  export type ComboboxChipProps = HTMLAttributes<HTMLDivElement> & {
    /** Shows the × button that removes the chip */
    showRemove?: boolean;
    /** The chip element */
    ref?: HTMLElement | null;
  };
</script>

<script lang="ts">
  import { tick } from "svelte";
  import { cn } from "cn";
  import XIcon from "@lucide/svelte/icons/x";
  import { useCombobox } from "./combobox.svelte";

  let { class: className, showRemove = true, ref = $bindable(null), children, onkeydown, ...rest }: ComboboxChipProps = $props();

  const root = useCombobox();
  $effect(() => {
    if (ref) return root.registerChip(ref);
  });
  const index = $derived(ref ? root.chips.indexOf(ref) : -1);
  const disabled = $derived(root.disabled);

  // "Remove" plus the chip's text when its content is plain text, otherwise just "Remove"
  let removeLabel = $state("Remove");
  $effect(() => {
    if (!ref) return;
    const read = () => {
      const nodes = [...ref!.childNodes].filter((node) => !(node instanceof Element && node.matches("[data-slot=combobox-chip-remove]")));
      const text = nodes.every((node) => node.nodeType === Node.TEXT_NODE || node.nodeType === Node.COMMENT_NODE)
        ? nodes.map((node) => (node.nodeType === Node.TEXT_NODE ? node.textContent : "")).join("")
        : "";
      removeLabel = text.trim() ? `Remove ${text.trim()}` : "Remove";
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(ref, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  });

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      return index > 0 ? index - 1 : undefined;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      return index < root.chips.length - 1 ? index + 1 : undefined;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      const count = root.values.length;
      const next = index >= count - 1 ? count - 2 : index;
      event.preventDefault();
      event.stopPropagation();
      root.activeIndex = null;
      root.removeChip(index, event, "none");
      return next >= 0 ? next : undefined;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      return undefined;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      root.setOpen(true, { reason: "list-navigation", event });
      return undefined;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) return undefined;
    return index;
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  bind:this={ref}
  tabindex={-1}
  aria-disabled={disabled || undefined}
  data-disabled={disabled ? "" : undefined}
  data-slot="combobox-chip"
  class={cn(
    "flex h-6 max-w-full items-center gap-1 rounded-sm bg-[color-mix(in_srgb,var(--sui-ink)_4.5%,transparent)] pl-2 text-[12.5px] whitespace-nowrap text-ink shadow-[inset_0_0_0_0.5px_var(--sui-border)] outline-none not-has-data-[slot=combobox-chip-remove]:pr-2 has-disabled:pointer-events-none has-disabled:opacity-50 data-highlighted:bg-[color-mix(in_srgb,var(--sui-ink)_10%,transparent)]",
    className
  )}
  {...rest}
  onkeydown={(event) => {
    onkeydown?.(event);
    if (disabled || event.defaultPrevented) return;
    const next = handleKeyDown(event);
    // After a removal the chips re-render; focus the neighbour once they have
    if (next === undefined) root.inputEl?.focus();
    else tick().then(() => root.chips[next]?.focus());
  }}
>
  {@render children?.()}{#if showRemove}
    <button
      type="button"
      tabindex={-1}
      aria-disabled={disabled ? "true" : "false"}
      data-disabled={disabled ? "" : undefined}
      data-slot="combobox-chip-remove"
      aria-label={removeLabel}
      class="mr-0.5 grid size-[18px] place-items-center rounded-[4px] text-muted transition-colors hover:bg-[color-mix(in_srgb,var(--sui-ink)_10%,transparent)] hover:text-ink [&_svg]:size-3"
      onmousedown={(event) => event.preventDefault()}
      onclick={(event) => {
        if (disabled) return;
        event.stopPropagation();
        root.removeChip(index, event);
        root.inputEl?.focus();
      }}
      onkeydown={(event) => {
        if (disabled || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        event.stopPropagation();
        root.removeChip(index, event);
        root.inputEl?.focus();
      }}
    >
      <XIcon />
    </button>
  {/if}
</div>
