<!--
  One level of the Dropdown Menu: the root, or a submenu. Part of dropdown-menu.svelte – its styles live there.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { DropdownMenuItem } from "./dropdown-menu.svelte";

  export type DropdownMenuLevelProps = {
    id: string;
    items: DropdownMenuItem[];
    empty?: string | Snippet;
    labelledBy?: string;
    label?: string;
    /** A pick that closes the whole menu */
    onPick: () => void;
    /** Escape at the root, Tab anywhere – the trigger takes the focus */
    onClose: (focusBack: boolean | "now") => void;
    /** ← or Escape in a submenu: back to the item that opened it */
    onBack?: () => void;
  };
</script>

<script lang="ts">
  import { attributesOf, focusRow, isHugeIcon, itemsOf } from "./dropdown-menu.svelte";
  import SubMenu from "./dropdown-menu-sub.svelte";

  let { id, items, empty, labelledBy, label, onPick, onClose, onBack }: DropdownMenuLevelProps = $props();

  const uid = $props.id();
  let list: HTMLDivElement | null = $state(null);
  let glow = $state.raw<{ top: number; height: number; danger: boolean } | null>(null);
  let sub = $state.raw<{ index: number; focus: boolean } | null>(null);
  let timer = 0;
  /** What the timer will do: open the submenu of this index, or -1 to close the open one */
  let pending: number | null = null;
  const typed = { text: "", at: 0 };

  $effect(() => () => window.clearTimeout(timer));
  const stopTimer = () => {
    window.clearTimeout(timer);
    pending = null;
  };
  const later = (fn: () => void, ms: number, what: number) => {
    window.clearTimeout(timer);
    pending = what;
    timer = window.setTimeout(() => {
      pending = null;
      fn();
    }, ms);
  };

  const rowAt = (i: number) => list?.querySelector<HTMLElement>(`:scope > [data-index="${i}"]`) ?? null;
  /** The row a submenu sits beside – the one it opened from */
  const rowOf = (i: number) => () => rowAt(i);
  const openSub = (index: number, focus: boolean) => {
    stopTimer();
    const was = sub;
    sub = was?.index === index ? (focus ? { index, focus } : was) : { index, focus };
    // Already open from a hover: the keyboard steps into it right away
    if (focus && was?.index === index)
      focusRow(itemsOf(document.getElementById(`${uid}-sub`)?.querySelector(".ui-dmc__list") ?? null)[0]);
  };
  const back = () => {
    const at = sub?.index;
    sub = null;
    if (at != null) focusRow(rowAt(at));
  };

  const activate = (i: number, keyboard: boolean) => {
    const item = items[i];
    if (!item || item.disabled) return;
    if (item.submenu) {
      if (!keyboard && sub?.index === i && !sub.focus) sub = null;
      else openSub(i, keyboard);
      return;
    }
    item.onSelect?.();
    if (!item.keepOpen) onPick();
  };

  // Typing letters jumps to the next item that starts with them
  const typeahead = (key: string) => {
    const now = Date.now();
    typed.text = now - typed.at > 700 ? key : typed.text + key;
    typed.at = now;
    const q = typed.text.toLowerCase();
    const rows = itemsOf(list);
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const from = q.length === 1 ? at + 1 : Math.max(at, 0);
    for (let k = 0; k < rows.length; k++) {
      const row = rows[(from + k) % rows.length];
      if ((items[Number(row.dataset.index)]?.label ?? "").toLowerCase().startsWith(q)) return focusRow(row);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const rows = itemsOf(list);
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const index = at >= 0 ? Number(rows[at].dataset.index) : -1;
    const item = index >= 0 ? items[index] : undefined;
    const stop = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    const go = (i: number) => {
      stop();
      // Moving on from an item closes a submenu the pointer had opened
      if (sub) sub = null;
      if (rows.length) focusRow(rows[(i + rows.length) % rows.length]);
    };
    switch (e.key) {
      case "ArrowDown":
        return go(at + 1);
      case "ArrowUp":
        return go(at < 0 ? -1 : at - 1);
      case "Home":
      case "PageUp":
        return go(0);
      case "End":
      case "PageDown":
        return go(-1);
      case "ArrowRight":
        if (item?.submenu) {
          stop();
          openSub(index, true);
        }
        return;
      case "ArrowLeft":
        if (onBack) {
          stop();
          onBack();
        }
        return;
      case "Escape":
        stop();
        return onBack ? onBack() : onClose("now");
      case "Enter":
      case " ":
        stop();
        if (e.key === " " && Date.now() - typed.at < 700) return typeahead(" ");
        return activate(index, true);
      case "Tab":
        // The focus goes to the trigger first, so Tab moves on from there
        return onClose("now");
      default:
        if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
          stop();
          typeahead(e.key);
        }
    }
  };

  // The highlight follows the focused row – the pointer focuses the row it is on
  const onFocus = (e: FocusEvent) => {
    const row = e.target as HTMLElement;
    if (row === list || row.parentElement !== list) return (glow = null);
    glow = { top: row.offsetTop, height: row.offsetHeight, danger: row.hasAttribute("data-danger") };
  };
  const onBlur = (e: FocusEvent) => {
    const to = e.relatedTarget as HTMLElement | null;
    if (!to || to.parentElement !== list) glow = null;
  };
  const onPointerLeave = () => {
    stopTimer();
    // The pointer left: the highlight goes, the keys start again from the menu
    if (list?.contains(document.activeElement) && document.activeElement !== list) list?.focus({ preventScroll: true });
  };

  const onPointerMove = (e: PointerEvent, item: DropdownMenuItem, i: number) => {
    const row = e.currentTarget as HTMLElement;
    if (item.disabled) {
      if (document.activeElement !== list) list?.focus({ preventScroll: true });
      return;
    }
    if (document.activeElement !== row) row.focus({ preventScroll: true });
    // Rest on an item with a submenu to open it; on another item the open one closes after a beat
    if (item.submenu) {
      if (sub?.index === i) stopTimer();
      else if (pending !== i) later(() => openSub(i, false), 90, i);
    } else if (!sub) stopTimer();
    else if (pending !== -1) later(() => (sub = null), 220, -1);
  };

  const subItems = $derived(sub ? items[sub.index]?.submenu : undefined);
</script>

<div
  bind:this={list}
  {id}
  class="ui-dmc__list"
  role="menu"
  aria-orientation="vertical"
  aria-labelledby={labelledBy}
  aria-label={label}
  tabindex="-1"
  onkeydown={onKeyDown}
  onfocusin={onFocus}
  onfocusout={onBlur}
  onpointerleave={onPointerLeave}
>
  {#if glow}
    <span
      class="ui-dmc__glow"
      aria-hidden="true"
      data-danger={glow.danger || undefined}
      style:transform="translateY({glow.top}px)"
      style:height="{glow.height}px"
    ></span>
  {/if}
  {#if items.length === 0}
    <span class="ui-dmc__empty">{#if typeof empty === "function"}{@render empty()}{:else}{empty}{/if}</span>
  {/if}
  {#each items as item, i (`${i}-${item.label}`)}
    {@const choice = item.checked !== undefined && !item.submenu}
    {@const isOpen = sub?.index === i}
    {#if item.divider && i > 0}
      <span class="ui-dmc__sep" role="separator"></span>
    {/if}
    <div
      class="ui-dmc__item"
      role={!choice ? "menuitem" : item.type === "checkbox" ? "menuitemcheckbox" : "menuitemradio"}
      tabindex="-1"
      data-index={i}
      aria-checked={choice ? Boolean(item.checked) : undefined}
      aria-disabled={item.disabled || undefined}
      aria-haspopup={item.submenu ? "menu" : undefined}
      aria-expanded={item.submenu ? isOpen : undefined}
      aria-controls={item.submenu && isOpen ? `${uid}-sub-list` : undefined}
      data-danger={item.danger || undefined}
      data-rich={item.description ? "" : undefined}
      data-open={isOpen || undefined}
      onpointerdown={(e) => e.preventDefault()}
      onpointermove={(e) => onPointerMove(e, item, i)}
      onclick={(e) => activate(i, e.detail === 0)}
    >
      {#if item.logo || item.icon}
        <span class="ui-dmc__icon" data-logo={item.logo ? "" : undefined} aria-hidden="true">
          {#if item.logo}
            {@render item.logo()}
          {:else if isHugeIcon(item.icon)}
            <!-- A Hugeicons icon object is drawn as an inline SVG; a snippet is shown as it is -->
            <svg viewBox="0 0 24 24" fill="none" focusable="false">
              {#each item.icon as [tag, attrs], k (k)}
                <svelte:element this={tag} {...attributesOf(attrs)} />
              {/each}
            </svg>
          {:else if typeof item.icon === "function"}
            {@render item.icon()}
          {/if}
        </span>
      {/if}
      <span class="ui-dmc__label">
        <span class="ui-dmc__text" title={item.label}>{item.label}</span>
        {#if item.description}
          <span class="ui-dmc__desc" title={item.description}>{item.description}</span>
        {/if}
      </span>
      {#if item.shortcut}
        <kbd class="ui-dmc__kbd">{item.shortcut}</kbd>
      {/if}
      {#if item.submenu}
        <span class="ui-dmc__more" aria-hidden="true">
          <!-- Icons: Hugeicons Free (MIT, © Hugeicons, hugeicons.com) -->
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M9 6s6 4.42 6 6-6 6-6 6" />
          </svg>
        </span>
      {/if}
      {#if choice}
        <span class="ui-dmc__check" aria-hidden="true">
          {#if item.checked}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path class="ui-dmc__tick" d="M5 14 8.5 17.5 19 6.5" pathLength="1" />
            </svg>
          {/if}
        </span>
      {/if}
    </div>
  {/each}
</div>
{#if sub && subItems}
  <SubMenu
    id={`${uid}-sub`}
    listId={`${uid}-sub-list`}
    row={rowOf(sub.index)}
    items={subItems}
    focus={sub.focus}
    label={items[sub.index]?.label}
    onEnter={() => stopTimer()}
    onBack={back}
    {onPick}
    {onClose}
  />
{/if}
