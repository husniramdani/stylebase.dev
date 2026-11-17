<!-- A submenu and its trigger. The content stays in its parent's menu and enters the top layer. -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { MenuSub, MenuSubTrigger, createMenuController } from "@ui-sdk/svelte/menu";
  import type { ChangeDetails } from "@ui-sdk/core";
  import type { MenuOpenChangeReason } from "@ui-sdk/core/menu";
  import type { DropdownMenuItem } from "./dropdown-menu.svelte";
  import MenuLevel from "./dropdown-menu-level.svelte";
  let { item, index, onTab, children }: { item: DropdownMenuItem; index: number; onTab: () => void; children: Snippet } = $props();
  const id = $props.id();
  const controller = createMenuController();
  let row: HTMLDivElement | null = $state(null);
  let open = $state(false);
  let keyboard = false;
  function change(next: boolean, details: ChangeDetails<MenuOpenChangeReason>) {
    if (next) keyboard = details.event instanceof KeyboardEvent;
    open = next;
  }
  function click(event: MouseEvent) {
    event.preventDefault();
    if (event.detail && open && !keyboard) controller.close();
    else void controller.open({ focus: event.detail ? "none" : "first" });
  }
  function anchor() {
    const r = row?.getBoundingClientRect();
    return r && new DOMRect(r.left - 4, r.top - 4, r.width + 8, r.height + 8);
  }
</script>

<MenuSub {controller} bind:open={() => open, () => {}} delay={90} onOpenChange={change}>
  <MenuSubTrigger onclick={click} onpointerdown={(e) => e.preventDefault()}>
    {#snippet render({ props: part })}
      <div {...part} bind:this={row} class="ui-dmc__item" data-index={index} data-danger={item.danger || undefined}
        data-rich={item.description ? "" : undefined} data-open={open || undefined} aria-controls={open ? id : undefined}>
        {@render children()}
      </div>
    {/snippet}
  </MenuSubTrigger>
  {#if open}<MenuLevel {id} {controller} items={item.submenu!} label={item.label} {onTab} nested side="right" {anchor} />{/if}
</MenuSub>
