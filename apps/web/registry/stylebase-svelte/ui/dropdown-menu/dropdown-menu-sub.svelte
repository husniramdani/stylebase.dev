<!--
  A submenu of the Dropdown Menu: its own small panel in the top layer, beside the item that opened it (or on the
  other side). Part of dropdown-menu.svelte – its styles live there.
-->
<script lang="ts" module>
  import type { DropdownMenuItem } from "./dropdown-menu.svelte";

  export type DropdownMenuSubProps = {
    id: string;
    listId: string;
    row: () => HTMLElement | null;
    items: DropdownMenuItem[];
    focus: boolean;
    label?: string;
    onEnter: () => void;
    onBack: () => void;
    onPick: () => void;
    onClose: (focusBack: boolean | "now") => void;
  };
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { focusRow, hideLayer, itemsOf, place, showLayer } from "./dropdown-menu.svelte";
  import MenuLevel from "./dropdown-menu-level.svelte";

  let { id, listId, row, items, focus, label, onEnter, onBack, onPick, onClose }: DropdownMenuSubProps = $props();

  let panel: HTMLDivElement | null = $state(null);

  // Placed once when it opens, beside the row it opened from; it follows on scroll and resize
  $effect(() => {
    const el = panel;
    if (!el) return;
    return untrack(() => {
      const rowEl = row;
      showLayer(el);
      const update = () => {
        const r = rowEl()?.getBoundingClientRect();
        // Its first item lines up with the item that opened it: the panel's 4px padding sits above it
        if (r) place(el, new DOMRect(r.left - 4, r.top - 4, r.width + 8, r.height + 8), "right", "start", 4);
      };
      update();
      window.addEventListener("resize", update);
      window.addEventListener("scroll", update, true);
      return () => {
        window.removeEventListener("resize", update);
        window.removeEventListener("scroll", update, true);
        hideLayer(el);
      };
    });
  });

  $effect(() => {
    const el = panel;
    if (focus && el) untrack(() => focusRow(itemsOf(el.querySelector(".ui-dmc__list") ?? null)[0]));
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div bind:this={panel} {id} class="ui-dmc__panel" data-sub="" popover="manual" onpointerenter={onEnter}>
  <MenuLevel id={listId} {items} {label} {onPick} {onClose} {onBack} />
</div>
