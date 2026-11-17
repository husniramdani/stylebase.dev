<!--
  Dropdown Menu – a self-contained Svelte 5 component, clean style.
  A menu of actions or choices that opens from any trigger: icons, a quiet second line, shortcuts, dividers, red
  items for what can't be undone, checks for choices (radio or checkbox) and submenus that open to the side. One
  soft highlight glides to the row under the pointer or the arrow keys; typing a letter jumps to the item. The menu
  sits in the top layer, so no overflow cuts it, and it flips to whichever side has room.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  /** An icon from Hugeicons (e.g. `import { Copy01Icon } from "@hugeicons/core-free-icons"`) – drawn inline */
  export type HugeIcon = readonly (readonly [string, { readonly [key: string]: string | number }])[];

  export type DropdownMenuItem = {
    label: string;
    /** A second line in a lighter color */
    description?: string;
    /** A 16px glyph before the label: a snippet (an inline SVG) or a Hugeicons icon object */
    icon?: Snippet | HugeIcon;
    /** A brand mark (Gmail, Slack …) in place of the icon, in its own colors */
    logo?: Snippet;
    /** Shows a check – the item becomes a choice (true or false; leave it out for a plain action) */
    checked?: boolean;
    /** How a choice is announced: one of a set (radio, the default) or on/off on its own (checkbox) */
    type?: "radio" | "checkbox";
    /** Red text and icon, e.g. Delete */
    danger?: boolean;
    /** A keyboard shortcut on the right, e.g. "⌥⌘R" – shown only, wire the keys up yourself */
    shortcut?: string;
    /** A line above this item, to group the ones after it */
    divider?: boolean;
    /** Shown, but can't be picked; the arrow keys skip it */
    disabled?: boolean;
    /** The menu stays open after a pick – for checkboxes you tick several of */
    keepOpen?: boolean;
    /** More items that open to the side on hover, →, Enter or Space */
    submenu?: DropdownMenuItem[];
    onSelect?: () => void;
  };

  /** Spread these on the trigger: they wire up its name, state and the click */
  export type DropdownMenuTriggerProps = {
    id: string;
    "aria-haspopup": "menu";
    "aria-expanded": boolean;
    "aria-controls"?: string;
    onclick: (event?: { detail?: number }) => void;
  };

  export type DropdownMenuProps = {
    /** Draws the trigger – it gets the open state, a toggle and the props to spread on it */
    trigger: Snippet<
      [
        {
          open: boolean;
          toggle: (event?: { detail?: number }) => void;
          triggerProps: DropdownMenuTriggerProps;
        },
      ]
    >;
    items: DropdownMenuItem[];
    /** start: the menu's left edge on the trigger's · end: the right edges line up */
    align?: "start" | "end";
    /** Where it opens; it flips when there is no room */
    side?: "bottom" | "top";
    /** A small heading above the items – it also names the menu */
    title?: string;
    /** Anything above the items, e.g. who is signed in */
    header?: Snippet;
    /** Makes it controlled – use bind:open for two-way binding */
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Classes on the menu panel itself (class goes on the wrapper around trigger and menu) */
    menuClass?: string;
    /** The menu's width – by default it fits its items (at least 168px) */
    width?: number | string;
    /** Shown when there are no items */
    empty?: string | Snippet;
    /** On the wrapper around the trigger */
    class?: string;
    /** Names the menu when there is no title */
    "aria-label"?: string;
  };

  type Start = "first" | "last" | "menu";

  /* ---------- Helpers (shared with the menu levels) ---------- */

  /** The rows of one level that can be focused – not separators, not disabled ones, not a submenu's */
  export const itemsOf = (menu: Element | null) =>
    menu ? [...menu.querySelectorAll<HTMLElement>(':scope > [role^="menuitem"]:not([aria-disabled="true"])')] : [];

  export function focusRow(row: HTMLElement | null | undefined) {
    if (!row) return;
    row.focus({ preventScroll: true });
    row.scrollIntoView?.({ block: "nearest" });
  }

  /** The trigger: the anchor's first control that isn't inside the menu */
  function triggerOf(anchor: HTMLElement | null, panel: HTMLElement | null) {
    if (!anchor) return null;
    const all = anchor.querySelectorAll<HTMLElement>("button, [href], input, [tabindex]");
    for (const el of all) if (!panel?.contains(el)) return el;
    return null;
  }

  /** After a pick the menu is gone – the trigger takes the focus back, unless the pick moved it somewhere (a rename field) */
  const refocus = (trigger: HTMLElement | null) =>
    window.setTimeout(() => {
      const at = document.activeElement;
      if (trigger?.isConnected && (!at || at === document.body)) trigger.focus({ preventScroll: true });
    });

  /** The top layer, so no overflow cuts it and no z-index fights it */
  export function showLayer(el: HTMLElement) {
    if ("showPopover" in el && !el.matches(":popover-open")) el.showPopover();
  }
  export function hideLayer(el: HTMLElement) {
    if ("hidePopover" in el && el.isConnected && el.matches(":popover-open")) el.hidePopover();
  }

  /** Menus placed once already – a later placing is a move, not an opening */
  const placed = new WeakSet<HTMLElement>();

  /**
   * Puts a fixed panel next to a rectangle: on the preferred side, or the other one when that has more room; the
   * edge it lines up with switches when it would stick out, and it is pushed inside the window as a last resort.
   * Too tall for the room it gets: it scrolls.
   */
  export function place(
    el: HTMLElement,
    r: DOMRect,
    side: "top" | "bottom" | "left" | "right",
    align: "start" | "end",
    gap: number,
  ) {
    const pad = 8;
    // The trigger's width, for a menu that should be at least as wide: min-width: var(--ui-dmc-trigger-w)
    el.style.setProperty("--ui-dmc-trigger-w", `${Math.round(r.width)}px`);
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    el.style.maxHeight = "";
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const room = {
      bottom: vh - r.bottom - gap - pad,
      top: r.top - gap - pad,
      right: vw - r.right - gap - pad,
      left: r.left - gap - pad,
    };
    const flip = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
    let s: keyof typeof room = side;
    let a = align;
    let top: number;
    let left: number;
    const vertical = s === "top" || s === "bottom";
    if (room[s] < (vertical ? h : w) && room[flip[s]] > room[s]) s = flip[s];
    if (!vertical && room[s] < w) {
      // No room beside it on a narrow screen: under the row, a little indented
      s = "bottom";
      top = r.bottom - 2;
      left = Math.min(Math.max(pad, r.left + 16), vw - pad - w);
      el.style.maxHeight = `${Math.max(120, vh - top - pad)}px`;
    } else if (s === "top" || s === "bottom") {
      const fit = Math.min(h, Math.max(120, room[s]));
      top = s === "bottom" ? r.bottom + gap : r.top - gap - fit;
      left = a === "start" ? r.left : r.right - w;
      if (a === "start" && left + w > vw - pad && r.right - w >= pad) {
        a = "end";
        left = r.right - w;
      } else if (a === "end" && left < pad && r.left + w <= vw - pad) {
        a = "start";
        left = r.left;
      }
      left = Math.min(Math.max(pad, left), vw - pad - w);
      if (h > fit) el.style.maxHeight = `${fit}px`;
    } else {
      left = s === "right" ? r.right + gap : r.left - gap - w;
      top = a === "start" ? r.top : r.bottom - h;
      if (top + h > vh - pad) top = Math.max(pad, vh - pad - h);
      if (top < pad) top = pad;
      if (h > vh - 2 * pad) el.style.maxHeight = `${vh - 2 * pad}px`;
    }
    el.style.top = `${Math.round(top)}px`;
    el.style.left = `${Math.round(left)}px`;
    // A side that flips once it is open (on scroll) moves the menu without playing its entrance again
    if (placed.has(el) && el.dataset.side !== s) el.style.animation = "none";
    placed.add(el);
    el.dataset.side = s;
    el.dataset.align = a;
  }

  export const isHugeIcon = (icon: unknown): icon is HugeIcon =>
    Array.isArray(icon) && icon.length > 0 && icon.every((part) => Array.isArray(part) && typeof part[0] === "string");

  // Hugeicons objects use React's prop names (strokeWidth); the DOM wants the SVG attribute names (stroke-width)
  const CAMEL = new Set(["viewBox", "pathLength", "preserveAspectRatio", "gradientUnits", "gradientTransform"]);
  /** One part's attributes, as SVG attributes */
  export const attributesOf = (attrs: { readonly [key: string]: string | number }) =>
    Object.fromEntries(
      Object.entries(attrs)
        .filter(([name]) => name !== "key")
        .map(([name, value]) => [CAMEL.has(name) ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), value]),
    );
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import MenuLevel from "./dropdown-menu-level.svelte";

  let {
    trigger,
    items,
    align = "start",
    side = "bottom",
    title,
    header,
    open = $bindable(),
    defaultOpen = false,
    onOpenChange,
    menuClass,
    width,
    empty = "Nothing here yet",
    class: className,
    "aria-label": ariaLabel,
  }: DropdownMenuProps = $props();

  const uid = $props.id();
  const triggerId = `${uid}-trigger`;
  const menuId = `${uid}-menu`;
  const titleId = `${uid}-title`;

  let own = $state(untrack(() => defaultOpen));
  const current = $derived(open ?? own);
  let anchor: HTMLSpanElement | null = $state(null);
  let panel: HTMLDivElement | null = $state(null);
  // Where the focus goes when it opens; open from the start (a demo, a restored view) leaves the focus alone
  let start: Start = "first";
  let wasClosed = untrack(() => !current);
  let label = $state<string | undefined>(triggerId);
  const list = $derived(Array.isArray(items) ? items.filter(Boolean) : []);

  const setOpen = (next: boolean) => {
    if (next === current) return;
    if (open === undefined) own = next;
    else open = next;
    onOpenChange?.(next);
  };
  const trig = () => triggerOf(anchor, panel);
  /** focusBack: after the pick (unless the pick moved the focus) · "now": Escape and Tab – Tab then moves on from the trigger */
  const close = (focusBack: boolean | "now") => {
    if (focusBack === "now") trig()?.focus({ preventScroll: true });
    setOpen(false);
    if (focusBack === true) refocus(trig());
  };
  const toggle = (event?: { detail?: number }) => {
    // A pointer click opens it with the focus on the menu itself; Enter, Space or a call from code on the first item
    start = event?.detail ? "menu" : "first";
    setOpen(!current);
  };

  // A trigger that doesn't spread triggerProps still gets a name to point at and says it opens a menu
  $effect(() => {
    if (!anchor) return;
    untrack(() => {
      const t = trig();
      if (!t) return;
      if (!t.id) t.id = triggerId;
      if (!t.hasAttribute("aria-haspopup")) t.setAttribute("aria-haspopup", "menu");
      label = t.id;
    });
  });

  // Into the top layer and next to the trigger, before paint; it follows on scroll and resize
  $effect(() => {
    const el = panel;
    const s = side;
    const a = align;
    if (!current || !el) return;
    return untrack(() => {
      showLayer(el);
      const update = () => anchor && place(el, anchor.getBoundingClientRect(), s, a, 6);
      update();
      window.addEventListener("resize", update);
      window.addEventListener("scroll", update, true);
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
      ro?.observe(el);
      return () => {
        window.removeEventListener("resize", update);
        window.removeEventListener("scroll", update, true);
        ro?.disconnect();
        hideLayer(el);
      };
    });
  });

  // The focus moves in: onto the checked item (or the first, or the last after ↑), or onto the menu after a click
  $effect(() => {
    if (!current) {
      wasClosed = true;
      return;
    }
    const el = panel;
    if (!el) return;
    untrack(() => {
      const menu = el.querySelector<HTMLElement>(":scope > .ui-dmc__list");
      const how = start;
      if (!menu || !wasClosed) return;
      if (how === "menu") return menu.focus({ preventScroll: true });
      const rows = itemsOf(menu);
      const checked = rows.find((r) => r.getAttribute("aria-checked") === "true");
      focusRow((how === "last" ? rows[rows.length - 1] : (checked ?? rows[0])) ?? menu);
    });
  });

  // A press anywhere else closes it, without taking the focus back
  $effect(() => {
    if (!current) return;
    const down = (e: PointerEvent) => {
      if (!anchor?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  });

  // ↓ or ↑ on the closed trigger opens it, like Enter and Space do
  const onKeyDown = (e: KeyboardEvent) => {
    if (current || (e.key !== "ArrowDown" && e.key !== "ArrowUp") || panel?.contains(e.target as Node)) return;
    e.preventDefault();
    start = e.key === "ArrowUp" ? "last" : "first";
    setOpen(true);
  };
  // Tabbing away from the trigger and its menu closes it
  const onBlur = (e: FocusEvent) => {
    const to = e.relatedTarget as Node | null;
    if (current && to && !anchor?.contains(to)) close(false);
  };

  const triggerProps: DropdownMenuTriggerProps = $derived({
    id: triggerId,
    "aria-haspopup": "menu",
    "aria-expanded": current,
    "aria-controls": current ? menuId : undefined,
    onclick: toggle,
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<span bind:this={anchor} class={["ui-dmc", className]} onkeydown={onKeyDown} onfocusout={onBlur}>
  {@render trigger({ open: current, toggle, triggerProps })}
  {#if current}
    <div
      bind:this={panel}
      class={["ui-dmc__panel", menuClass]}
      popover="manual"
      data-side={side}
      data-align={align}
      style:width={width != null ? (typeof width === "number" ? `${width}px` : width) : undefined}
      style:max-width={width != null ? "calc(100vw - 16px)" : undefined}
    >
      {@render header?.()}
      {#if title}
        <span class="ui-dmc__title" id={titleId}>{title}</span>
      {/if}
      <MenuLevel
        id={menuId}
        items={list}
        {empty}
        labelledBy={title ? titleId : ariaLabel ? undefined : label}
        label={title ? undefined : ariaLabel}
        onPick={() => close(true)}
        onClose={close}
      />
    </div>
  {/if}
</span>

<style>:global {
/* Colors and motion as variables – override them on .ui-dmc (see Theming in the docs) */
.ui-dmc {
  --ui-dmc-surface: var(--sb-overlay, var(--sb-surface, #ffffff));
  --ui-dmc-ink: var(--sb-ink, rgba(0, 0, 0, 0.88));
  --ui-dmc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-dmc-icon: var(--sb-muted, rgba(0, 0, 0, 0.45));
  --ui-dmc-faint: var(--sb-placeholder, rgba(0, 0, 0, 0.27));
  --ui-dmc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-dmc-glow: rgba(0, 0, 0, 0.035);
  --ui-dmc-danger: var(--sb-red, #f04438);
  --ui-dmc-danger-glow: color-mix(in srgb, var(--sb-red, #f04438) 8%, transparent);
  --ui-dmc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 12px 32px -8px rgba(0, 0, 0, 0.16));
  --ui-dmc-focus: var(--sb-focus, rgba(0, 96, 226, 0.7));
  --ui-dmc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  --ui-dmc-radius: calc(var(--sb-radius-lg, 10px) + 2px);
  --ui-dmc-row-radius: calc(var(--sb-radius-sm, 5px) + 3px);

  position: relative;
  display: inline-flex;
  min-width: 0;
}

/* The menu: a white card in the top layer, a 0.5px edge and a soft drop */
.ui-dmc__panel {
  position: fixed;
  inset: auto;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 168px;
  /* Fits its content up to 320px – long items shorten with … (full text on hover) instead of stretching it; the width prop lifts the cap */
  max-width: min(320px, calc(100vw - 16px));
  max-height: calc(100vh - 16px);
  margin: 0;
  padding: 4px;
  border: 0;
  border-radius: var(--ui-dmc-radius);
  background: var(--ui-dmc-surface);
  box-shadow: var(--ui-dmc-shadow);
  color: var(--ui-dmc-ink);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  text-align: start;
  overflow: visible;
  -webkit-font-smoothing: antialiased;
  transform-origin: top left;
  animation: ui-dmc-in 220ms var(--ui-dmc-ease) both;
}
.ui-dmc__panel::backdrop { display: none; }
.ui-dmc__panel[data-align="end"] { transform-origin: top right; }
.ui-dmc__panel[data-side="top"] { transform-origin: bottom left; animation-name: ui-dmc-in-up; }
.ui-dmc__panel[data-side="top"][data-align="end"] { transform-origin: bottom right; }
.ui-dmc__panel[data-side="right"] { transform-origin: top left; animation-name: ui-dmc-in-side; animation-duration: 160ms; }
.ui-dmc__panel[data-side="left"] { transform-origin: top right; animation-name: ui-dmc-in-side; animation-duration: 160ms; }

.ui-dmc__title { display: block; flex: none; padding: 6px 10px 4px; font-size: 12px; line-height: 16px; font-weight: 500; color: var(--ui-dmc-faint); }

/* The rows; a long menu scrolls inside the card */
.ui-dmc__list {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 1px;
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.ui-dmc__list:focus { outline: none; }

/* One soft highlight that glides between the rows */
.ui-dmc__glow {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  border-radius: var(--ui-dmc-row-radius);
  background: var(--ui-dmc-glow);
  pointer-events: none;
  transition: transform 180ms var(--ui-dmc-ease), height 180ms var(--ui-dmc-ease), background-color 120ms ease;
}
.ui-dmc__glow[data-danger] { background: var(--ui-dmc-danger-glow); }

.ui-dmc__item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  box-sizing: border-box;
  min-width: 0;
  min-height: 32px;
  padding: 0 10px;
  border-radius: var(--ui-dmc-row-radius);
  color: var(--ui-dmc-text);
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: color 120ms ease;
}
.ui-dmc__item[data-rich] { min-height: 44px; padding: 6px 10px; }
.ui-dmc__item:focus { outline: none; color: var(--ui-dmc-ink); }
.ui-dmc__item:focus-visible { outline: 2px solid var(--ui-dmc-focus); outline-offset: -2px; }
/* The item whose submenu is open keeps a highlight while the focus is in the submenu */
.ui-dmc__item[data-open] { color: var(--ui-dmc-ink); }
.ui-dmc__item[data-open]:not(:focus) { background: var(--ui-dmc-glow); }
.ui-dmc__item[aria-checked="true"] { color: var(--ui-dmc-ink); font-weight: 500; }
.ui-dmc__item[data-danger], .ui-dmc__item[data-danger]:focus { color: var(--ui-dmc-danger); }
.ui-dmc__item[aria-disabled="true"] { color: var(--ui-dmc-faint); cursor: default; }

.ui-dmc__icon { display: grid; flex: none; place-items: center; width: 16px; height: 16px; color: var(--ui-dmc-icon); transition: color 120ms ease; }
.ui-dmc__icon > svg { display: block; width: 15px; height: 15px; }
.ui-dmc__icon[data-logo] > svg, .ui-dmc__icon[data-logo] > img { width: 14px; height: 14px; }
.ui-dmc__item:focus .ui-dmc__icon:not([data-logo]), .ui-dmc__item[data-open] .ui-dmc__icon:not([data-logo]) { color: var(--ui-dmc-ink); }
.ui-dmc__item[data-danger] .ui-dmc__icon { color: var(--ui-dmc-danger); }
.ui-dmc__item[aria-disabled="true"] .ui-dmc__icon { opacity: 0.5; color: var(--ui-dmc-icon); }

/* Long names stay on one line – the full name on hover */
.ui-dmc__label { display: grid; flex: 1; gap: 1px; min-width: 0; }
.ui-dmc__text, .ui-dmc__desc { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-dmc__desc { font-size: 12px; line-height: 16px; font-weight: 400; color: var(--ui-dmc-faint); }

.ui-dmc__kbd { flex: none; padding-left: 16px; font: inherit; font-size: 12px; font-weight: 400; letter-spacing: 0.04em; color: var(--ui-dmc-faint); }
.ui-dmc__more, .ui-dmc__check { display: grid; flex: none; place-items: center; width: 14px; height: 14px; }
.ui-dmc__more { color: var(--ui-dmc-faint); }
.ui-dmc__check { color: var(--ui-dmc-ink); }
.ui-dmc__more > svg, .ui-dmc__check > svg { display: block; width: 14px; height: 14px; }
.ui-dmc__tick { stroke-dasharray: 1; animation: ui-dmc-draw 280ms 40ms var(--ui-dmc-ease) both; }

.ui-dmc__sep { display: block; height: 1px; margin: 4px 6px; background: var(--ui-dmc-line); }
.ui-dmc__empty { display: block; padding: 6px 8px; color: var(--ui-dmc-faint); }

@keyframes ui-dmc-in { from { opacity: 0; transform: scale(0.96) translateY(-4px); } }
@keyframes ui-dmc-in-up { from { opacity: 0; transform: scale(0.96) translateY(4px); } }
@keyframes ui-dmc-in-side { from { opacity: 0; transform: scale(0.98); } }
@keyframes ui-dmc-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }

/* Touch screens: rows a finger can hit */
@media (pointer: coarse) {
  .ui-dmc__item { min-height: 40px; }
  .ui-dmc__item[data-rich] { min-height: 48px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-dmc__panel, .ui-dmc__tick { animation-duration: 1ms; }
  .ui-dmc__glow, .ui-dmc__item, .ui-dmc__icon { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-dmc {
  --ui-dmc-surface: var(--sb-overlay, var(--sb-surface, #1b1b1e));
  --ui-dmc-ink: var(--sb-ink, rgba(255, 255, 255, 0.9));
  --ui-dmc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-dmc-icon: var(--sb-muted, rgba(255, 255, 255, 0.45));
  --ui-dmc-faint: var(--sb-placeholder, rgba(255, 255, 255, 0.28));
  --ui-dmc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-dmc-glow: rgba(255, 255, 255, 0.06);
  --ui-dmc-danger: var(--sb-red, #ff6b5f);
  --ui-dmc-danger-glow: color-mix(in srgb, var(--sb-red, #ff6b5f) 14%, transparent);
  --ui-dmc-shadow: var(--sb-shadow-popover, 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.14)), 0 12px 32px -8px rgba(0, 0, 0, 0.6));
  --ui-dmc-focus: var(--sb-focus, rgba(77, 141, 255, 0.8));
  color-scheme: dark;
}
}</style>
