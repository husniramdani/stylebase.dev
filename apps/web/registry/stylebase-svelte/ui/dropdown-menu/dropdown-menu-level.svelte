<!-- One level of the Dropdown Menu. UI SDK owns navigation, selection and dismissal; styles live in dropdown-menu.svelte. -->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { MenuController, MenuContentProps } from "@ui-sdk/core/menu";
  import type { DropdownMenuItem } from "./dropdown-menu.svelte";
  export type DropdownMenuLevelProps = {
    id: string;
    controller: MenuController;
    items: DropdownMenuItem[];
    empty?: string | Snippet;
    labelledBy?: string;
    label?: string;
    panel?: HTMLDivElement | null;
    anchor: () => DOMRect | undefined;
    side: "top" | "bottom" | "left" | "right";
    align?: "start" | "end";
    nested?: boolean;
    finalFocus?: MenuContentProps["finalFocus"];
    onTab: () => void;
    header?: Snippet;
    menuClass?: string;
    width?: number | string;
  };
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { MenuContent, MenuItem } from "@ui-sdk/svelte/menu";
  import { attributesOf, isHugeIcon, spotOf } from "./dropdown-menu.svelte";
  import SubMenu from "./dropdown-menu-sub.svelte";
  let { id, controller, items, empty, labelledBy, label, panel = $bindable(null), anchor, side, align = "start", nested,
    finalFocus, onTab, header, menuClass, width }: DropdownMenuLevelProps = $props();
  let list: HTMLDivElement | null = $state(null);
  let glow = $state.raw<{ top: number; height: number; danger: boolean } | null>(null);
  let fit = $state(untrack(() => ({ side, align })));
  let previousSide: typeof side | undefined;
  const at = {
    getBoundingClientRect: () => {
      const el = panel;
      const r = anchor() ?? new DOMRect();
      if (!el) return r;
      const spot = spotOf(el, r, side, align, nested ? 4 : 6);
      const style = getComputedStyle(el);
      const w = parseFloat(style.width);
      const h = parseFloat(style.height);
      const vertical = fit.side === "top" || fit.side === "bottom";
      return new DOMRect(
        spot.left + (vertical ? (fit.align === "end" ? w : 0) : fit.side === "left" ? w : 0),
        spot.top + (vertical ? (fit.side === "top" ? h : 0) : fit.align === "end" ? h : 0), 0, 0
      );
    }
  };
  $effect(() => {
    const el = panel;
    const s = side;
    const a = align;
    if (!el) return;
    return untrack(() => {
      const update = () => {
        const r = anchor();
        if (!r) return;
        const next = spotOf(el, r, s, a, nested ? 4 : 6);
        if (previousSide && previousSide !== next.side) el.style.animation = "none";
        previousSide = next.side;
        if (next.side !== fit.side || next.align !== fit.align) fit = { side: next.side, align: next.align };
      };
      update();
      window.addEventListener("resize", update);
      window.addEventListener("scroll", update, true);
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => {
        window.removeEventListener("resize", update);
        window.removeEventListener("scroll", update, true);
        ro.disconnect();
      };
    });
  });
  function keydown(event: KeyboardEvent, own: unknown) {
    if (event.key === "Tab") {
      onTab();
      event.stopPropagation();
    } else {
      if (event.target === panel && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
        void controller.open({ focus: event.key === "ArrowUp" ? "last" : "first" });
        event.preventDefault();
      } else if (event.target === panel && (event.key === "Enter" || event.key === " ")) event.preventDefault();
      else if (typeof own === "function") own(event);
      if (event.defaultPrevented || (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  }
  function focusin(event: FocusEvent, own: unknown) {
    if (typeof own === "function") own(event);
    const row = event.target as HTMLElement;
    glow = row.parentElement === list ? { top: row.offsetTop, height: row.offsetHeight, danger: row.hasAttribute("data-danger") } : null;
  }
  function focusout(event: FocusEvent) {
    if ((event.relatedTarget as HTMLElement | null)?.parentElement !== list) glow = null;
  }
</script>

<MenuContent anchor={at} side={fit.side} align={fit.align} sideOffset={0} alignOffset={0} collisionPadding={8} {finalFocus}>
  {#snippet render({ props: part })}
    <div {...part} bind:this={panel} {id} class={["ui-dmc__panel", menuClass]} data-sub={nested ? "" : undefined}
      aria-orientation="vertical" aria-labelledby={labelledBy} aria-label={label}
      style={part.style as string | undefined} style:outline="none"
      style:width={width == null ? undefined : typeof width === "number" ? `${width}px` : width}
      style:max-width={width == null ? undefined : "calc(100vw - 16px)"}
      onkeydown={(e) => keydown(e, part.onkeydown)} onfocusin={(e) => focusin(e, part.onfocusin)} onfocusout={focusout}>
      {@render header?.()}
      <div bind:this={list} class="ui-dmc__list">
        {#if glow}<span class="ui-dmc__glow" aria-hidden="true" data-danger={glow.danger || undefined} style:transform="translateY({glow.top}px)" style:height="{glow.height}px"></span>{/if}
        {#if items.length === 0}<span class="ui-dmc__empty">{#if typeof empty === "function"}{@render empty()}{:else}{empty}{/if}</span>{/if}
        {#each items as item, i (`${i}-${item.label}`)}
          {@const choice = item.checked !== undefined && !item.submenu}
          {@const rowProps = {
            class: "ui-dmc__item", role: !choice ? "menuitem" : item.type === "checkbox" ? "menuitemcheckbox" : "menuitemradio",
            tabindex: -1, "data-index": i, "aria-checked": choice ? Boolean(item.checked) : undefined,
            "aria-disabled": item.disabled || undefined, "data-danger": item.danger || undefined, "data-rich": item.description ? "" : undefined,
          }}
          {#snippet content()}
            {#if item.logo || item.icon}
              <span class="ui-dmc__icon" data-logo={item.logo ? "" : undefined} aria-hidden="true">
                {#if item.logo}{@render item.logo()}
                {:else if isHugeIcon(item.icon)}
                  <svg viewBox="0 0 24 24" fill="none" focusable="false">{#each item.icon as [tag, attrs], k (k)}<svelte:element this={tag} {...attributesOf(attrs)} />{/each}</svg>
                {:else if typeof item.icon === "function"}{@render item.icon()}{/if}
              </span>
            {/if}
            <span class="ui-dmc__label">
              <span class="ui-dmc__text" title={item.label}>{item.label}</span>
              {#if item.description}<span class="ui-dmc__desc" title={item.description}>{item.description}</span>{/if}
            </span>
            {#if item.shortcut}<kbd class="ui-dmc__kbd">{item.shortcut}</kbd>{/if}
            {#if item.submenu}<span class="ui-dmc__more" aria-hidden="true">
              <!-- Icons: Hugeicons Free (MIT, © Hugeicons, hugeicons.com) -->
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6s6 4.42 6 6-6 6-6 6" /></svg>
            </span>{/if}
            {#if choice}<span class="ui-dmc__check" aria-hidden="true">{#if item.checked}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="ui-dmc__tick" d="M5 14 8.5 17.5 19 6.5" pathLength="1" /></svg>
            {/if}</span>{/if}
          {/snippet}
          {#if item.divider && i > 0}<span class="ui-dmc__sep" role="separator"></span>{/if}
          {#if item.disabled}
            <div {...rowProps} onpointerdown={(e) => e.preventDefault()} onpointermove={() => panel?.focus({ preventScroll: true })}>{@render content()}</div>
          {:else if item.submenu}
            <SubMenu {item} index={i} {onTab}>{@render content()}</SubMenu>
          {:else}
            <MenuItem label={item.label} onSelect={() => { item.onSelect?.(); }} closeOnSelect={!item.keepOpen}>
              {#snippet render({ props: row })}<div {...row} {...rowProps} onpointerdown={(e) => e.preventDefault()}>{@render content()}</div>{/snippet}
            </MenuItem>
          {/if}
        {/each}
      </div>
    </div>
  {/snippet}
</MenuContent>
