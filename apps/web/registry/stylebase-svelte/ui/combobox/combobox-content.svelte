<!--
  ComboboxContent – the popup that holds the list, opened in the top layer and placed against the input box, or
  against anchor. It matches the anchor's width, flips to the other side when there is no room, and stops at the
  space left on screen. It fades and grows in, and plays that in reverse on close.
-->
<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";
  import type { ComboboxAlign, ComboboxSide } from "./combobox.svelte";

  export type ComboboxContentProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** Which side the list opens on. It flips when there is no room. */
    side?: ComboboxSide;
    /** Gap between the input and the list, in pixels */
    sideOffset?: number;
    /** How the list lines up with the input */
    align?: ComboboxAlign;
    /** Shift along the input edge, in pixels */
    alignOffset?: number;
    /** What the list lines up with: the object from useComboboxAnchor, or an element */
    anchor?: { current: Element | null } | Element | null;
    /** The popup element */
    ref?: HTMLElement | null;
    children?: import("svelte").Snippet;
  };
</script>

<script lang="ts">
  import { cn } from "cn";
  import { ComboboxContent } from "@ui-sdk/svelte/combobox";
  import { useCombobox } from "./combobox.svelte";

  let {
    class: className,
    side = "bottom",
    sideOffset = 6,
    align = "start",
    alignOffset = 0,
    anchor,
    ref = $bindable(null),
    children,
    ...rest
  }: ComboboxContentProps = $props();

  const root = useCombobox();
  // Chips anchor the list themselves; a single input lines up with its whole box, chevron included
  const anchorEl = $derived((anchor && "current" in anchor ? anchor.current : anchor) ?? root.groupEl);
</script>

<ComboboxContent
  side={side === "inline-start" ? "start" : side === "inline-end" ? "end" : side}
  {align}
  {sideOffset}
  {alignOffset}
  anchor={anchorEl}
  class={cn(
    "group/combobox-content relative max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-36 origin-(--transform-origin) overflow-hidden rounded-xl bg-overlay text-main shadow-popover duration-150 [--list-height:var(--available-height)] data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
    className
  )}
  {...rest}
>
  {#snippet render({ props, children: inside, state })}
    <div {...props} bind:this={ref}>{@render inside?.(state)}</div>
  {/snippet}
  {@render children?.()}
</ComboboxContent>
