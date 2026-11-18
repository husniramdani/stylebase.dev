<!--
  Switch – a self-contained Svelte 5 component, clean style.
  On or off for something that takes effect right away: a real checkbox with role="switch", a label and a quiet
  second line, the switch at the start or at the end of the row (settings rows put it on the right). The thumb
  slides and stretches while it's pressed. Focus shows a ring only from the keyboard.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";

  export type SwitchProps = Omit<HTMLInputAttributes, "type" | "size" | "role"> & {
    /** Shown next to the switch; clicking it toggles */
    label?: string | Snippet;
    /** A quiet second line under the label */
    description?: string | Snippet;
    /** start: the switch before the text · end: after it, across the row – the settings look */
    placement?: "start" | "end";
    /** sm 16 · md 20 high */
    size?: "sm" | "md";
    /** On or off – use bind:checked for two-way binding */
    checked?: boolean;
    /** Called with the new state when the user flips it */
    onCheckedChange?: (checked: boolean) => void;
    /** The underlying <input>, for focus or measuring */
    ref?: HTMLInputElement | null;
  };
</script>

<script lang="ts">
  import { untrack } from "svelte";

  let {
    label,
    description,
    placement = "start",
    size = "md",
    class: className,
    id,
    disabled,
    checked = $bindable(),
    defaultChecked,
    onCheckedChange,
    onchange,
    ref = $bindable(null),
    "aria-describedby": describedBy,
    ...rest
  }: SwitchProps = $props();

  const autoId = $props.id();
  const inputId = $derived(id ?? `${autoId}-input`);
  const descId = `${autoId}-desc`;
  // The checked attribute holds the starting state, as with a native checkbox
  const initialChecked = untrack(() => Boolean(checked));
</script>

<!-- Written without whitespace between tags, so no stray text nodes end up in the label -->
{#snippet node(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

<div
  class={["ui-swc", className]}
  data-placement={placement === "end" ? "end" : "start"}
  data-size={size === "sm" ? "sm" : "md"}
  data-disabled={disabled || undefined}
>
  <label class="ui-swc__row" for={inputId}
    ><span class="ui-swc__control"
      ><input
        {...rest}
        bind:this={ref}
        bind:checked
        defaultChecked={defaultChecked ?? initialChecked}
        onchange={(event) => {
          onchange?.(event);
          onCheckedChange?.(event.currentTarget.checked);
        }}
        id={inputId}
        type="checkbox"
        role="switch"
        class="ui-swc__input"
        {disabled}
        aria-describedby={[describedBy, description ? descId : null].filter(Boolean).join(" ") || undefined}
      /><span class="ui-swc__track" aria-hidden="true"><span class="ui-swc__thumb"></span></span></span
    >{#if label != null || description != null}<span class="ui-swc__text"
        >{#if label != null}<span class="ui-swc__label">{@render node(label)}</span>{/if}{#if description != null}<span
            class="ui-swc__desc"
            id={descId}>{@render node(description)}</span
          >{/if}</span
      >{/if}</label
  >
</div>

<style>:global {
/* Colors and motion as variables – override them on .ui-swc (see Theming in the docs) */
.ui-swc {
  --ui-swc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-swc-subtle: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-swc-off: rgba(0, 0, 0, 0.12);
  --ui-swc-off-hover: rgba(0, 0, 0, 0.18);
  --ui-swc-on: var(--sb-primary, rgba(1, 1, 1, 0.88));
  --ui-swc-on-hover: rgba(0, 0, 0, 0.78);
  --ui-swc-thumb: #ffffff;
  --ui-swc-thumb-shadow: 0 1px 2px rgba(0, 0, 0, 0.18), 0 0 0 0.5px rgba(0, 0, 0, 0.04);
  --ui-swc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-swc-ease: cubic-bezier(0.22, 1, 0.36, 1);

  /* The track: --w × --h, the thumb --h minus 4px */
  --w: 32px;
  --h: 20px;

  min-width: 0;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-swc-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-swc[data-size="sm"] { --w: 26px; --h: 16px; }

.ui-swc__row { display: flex; align-items: flex-start; gap: 10px; min-width: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
/* At the end: the text first, the switch on the far right */
.ui-swc[data-placement="end"] .ui-swc__row { flex-direction: row-reverse; justify-content: space-between; gap: 16px; }
.ui-swc[data-disabled] .ui-swc__row { cursor: not-allowed; opacity: 0.5; }

/* The switch sits on the first line of the label, centered on it */
.ui-swc__control { position: relative; display: grid; flex: none; place-items: center; height: max(var(--h), 20px); }
.ui-swc__input { position: absolute; inset: -6px; width: calc(100% + 12px); height: calc(100% + 12px); margin: 0; opacity: 0; cursor: inherit; }
.ui-swc__track {
  position: relative;
  display: block;
  width: var(--w);
  height: var(--h);
  border-radius: 999px;
  background: var(--ui-swc-off);
  pointer-events: none;
  transition: background-color 200ms ease;
}
.ui-swc__thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: calc(var(--h) - 4px);
  height: calc(var(--h) - 4px);
  border-radius: 999px;
  background: var(--ui-swc-thumb);
  box-shadow: var(--ui-swc-thumb-shadow);
  transition: transform 260ms var(--ui-swc-ease), width 160ms var(--ui-swc-ease);
}
.ui-swc__row:hover .ui-swc__input:not(:disabled):not(:checked) + .ui-swc__track { background: var(--ui-swc-off-hover); }
.ui-swc__input:checked + .ui-swc__track { background: var(--ui-swc-on); }
.ui-swc__row:hover .ui-swc__input:not(:disabled):checked + .ui-swc__track { background: var(--ui-swc-on-hover); }
.ui-swc__input:checked + .ui-swc__track .ui-swc__thumb { transform: translateX(calc(var(--w) - var(--h))); }
/* Pressed: the thumb stretches toward where it's going */
.ui-swc__input:active:not(:disabled) + .ui-swc__track .ui-swc__thumb { width: calc(var(--h) + 1px); }
.ui-swc__input:active:not(:disabled):checked + .ui-swc__track .ui-swc__thumb { transform: translateX(calc(var(--w) - var(--h) - 5px)); }
.ui-swc__input:focus-visible + .ui-swc__track { outline: 2px solid var(--ui-swc-focus); outline-offset: 2px; }

.ui-swc__text { display: grid; flex: 1; min-width: 0; }
.ui-swc__label { color: var(--ui-swc-ink); overflow-wrap: anywhere; }
.ui-swc__desc { font-size: 12px; line-height: 16px; color: var(--ui-swc-subtle); overflow-wrap: anywhere; }

/* Touch screens: a bigger switch and 15px text */
@media (pointer: coarse) {
  .ui-swc { --w: 40px; --h: 24px; font-size: 15px; line-height: 22px; }
  .ui-swc[data-size="sm"] { --w: 34px; --h: 20px; }
  .ui-swc__control { height: max(var(--h), 22px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-swc__track, .ui-swc__thumb { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-swc {
  --ui-swc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-swc-subtle: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-swc-off: rgba(255, 255, 255, 0.16);
  --ui-swc-off-hover: rgba(255, 255, 255, 0.22);
  --ui-swc-on: var(--sb-primary, rgba(254, 254, 254, 0.9));
  --ui-swc-on-hover: rgba(255, 255, 255, 0.8);
  --ui-swc-thumb: #ffffff;
  --ui-swc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-swc__input:checked + .ui-swc__track .ui-swc__thumb { background: #161618; box-shadow: none; }
}</style>
