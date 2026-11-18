<!--
  Checkbox – a self-contained Svelte 5 component, clean style.
  A real checkbox with a label and a quiet second line, a third "some of them" state, an error, and a card variant
  where the whole row is the target. The box fills and its check draws itself. Focus shows a ring only from the
  keyboard. The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";

  export type CheckboxProps = Omit<HTMLInputAttributes, "type" | "size"> & {
    /** Shown next to the box; clicking it toggles */
    label?: string | Snippet;
    /** A quiet second line under the label */
    description?: string | Snippet;
    /** "Some of them" – a dash instead of the check, e.g. for Select all */
    indeterminate?: boolean;
    /** Marks it invalid and shows this under it */
    error?: string | Snippet;
    /** plain: the box and its text · card: a bordered row that is clickable as a whole and lights up when checked */
    variant?: "plain" | "card";
    /** Checked or not – use bind:checked for two-way binding */
    checked?: boolean;
    /** Called with the new state when the user toggles it */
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
    indeterminate = false,
    error,
    variant = "plain",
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
  }: CheckboxProps = $props();

  const autoId = $props.id();
  const inputId = $derived(id ?? `${autoId}-input`);
  const descId = `${autoId}-desc`;
  const errorId = `${autoId}-error`;
  const showsError = $derived(error != null && typeof error !== "boolean" && error !== "");
  // The checked attribute holds the starting state, as with a native checkbox
  const initialChecked = untrack(() => Boolean(checked));

  // Indeterminate is a property, not an attribute
  $effect(() => {
    if (ref) ref.indeterminate = indeterminate;
  });
</script>

<!-- Written without whitespace between tags, so no stray text nodes end up in the label -->
{#snippet node(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

<div
  class={["ui-chkc", className]}
  data-variant={variant === "card" ? "card" : "plain"}
  data-invalid={error ? true : undefined}
  data-disabled={disabled || undefined}
>
  <label class="ui-chkc__row" for={inputId}
    ><span class="ui-chkc__control"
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
        class="ui-chkc__input"
        {disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={[describedBy, description ? descId : null, showsError ? errorId : null].filter(Boolean).join(" ") ||
          undefined}
        data-indeterminate={indeterminate || undefined}
      /><span class="ui-chkc__box" aria-hidden="true"
        ><svg class="ui-chkc__mark" viewBox="0 0 16 16" width="16" height="16"
          ><path class="ui-chkc__tick" d="M4 8.5 6.75 11.25 12 5" pathLength={1} /><path
            class="ui-chkc__dash"
            d="M4.5 8h7"
            pathLength={1}
          /></svg
        ></span
      ></span
    >{#if label != null || description != null}<span class="ui-chkc__text"
        >{#if label != null}<span class="ui-chkc__label">{@render node(label)}</span>{/if}{#if description != null}<span
            class="ui-chkc__desc"
            id={descId}>{@render node(description)}</span
          >{/if}</span
      >{/if}</label
  >{#if showsError && error}<p class="ui-chkc__error" id={errorId} aria-live="polite">{@render node(error)}</p>{/if}
</div>

<style>:global {
/* Colors and motion as variables – override them on .ui-chkc (see Theming in the docs) */
.ui-chkc {
  --ui-chkc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-chkc-subtle: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-chkc-surface: var(--sb-surface, #fefefe);
  --ui-chkc-edge: var(--sb-border-strong, rgba(0, 0, 0, 0.18));
  --ui-chkc-edge-hover: rgba(0, 0, 0, 0.32);
  --ui-chkc-fill: var(--sb-primary, rgba(1, 1, 1, 0.88));
  --ui-chkc-on-fill: var(--sb-on-primary, #fefefe);
  --ui-chkc-card-shadow: 0 0 0 0.5px var(--sb-border, rgba(2, 2, 2, 0.08)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-chkc-card-shadow-hover: 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 4px 12px -6px rgba(0, 0, 0, 0.09), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-chkc-card-shadow-on: 0 0 0 0.5px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-chkc-card-wash: rgba(0, 0, 0, 0.025);
  --ui-chkc-danger: var(--sb-danger, #c5300b);
  --ui-chkc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-chkc-ease: cubic-bezier(0.22, 1, 0.36, 1);

  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-chkc-ink);
  -webkit-font-smoothing: antialiased;
}

.ui-chkc__row { display: flex; align-items: flex-start; gap: 10px; min-width: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.ui-chkc[data-disabled] .ui-chkc__row { cursor: not-allowed; opacity: 0.5; }

/* The box sits on the first line of the label, centered on it */
.ui-chkc__control { position: relative; display: grid; flex: none; place-items: center; width: 16px; height: 20px; }
/* The real input covers the box (and a bit more, for touch) – invisible, but it takes the clicks and the focus */
.ui-chkc__input { position: absolute; inset: -6px; width: calc(100% + 12px); height: calc(100% + 12px); margin: 0; opacity: 0; cursor: inherit; }
.ui-chkc__box {
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  box-sizing: border-box;
  border-radius: 4.5px;
  background: var(--ui-chkc-surface);
  box-shadow: inset 0 0 0 1px var(--ui-chkc-edge), 0 1px 1px rgba(0, 0, 0, 0.04);
  color: var(--ui-chkc-on-fill);
  pointer-events: none;
  transition: background-color 160ms ease, box-shadow 160ms ease, transform 160ms var(--ui-chkc-ease);
}
.ui-chkc__row:hover .ui-chkc__input:not(:checked):not(:indeterminate):not(:disabled) + .ui-chkc__box { box-shadow: inset 0 0 0 1px var(--ui-chkc-edge-hover), 0 1px 1px rgba(0, 0, 0, 0.04); }
.ui-chkc__input:active:not(:disabled) + .ui-chkc__box { transform: scale(0.9); }
.ui-chkc__input:is(:checked, :indeterminate) + .ui-chkc__box { background: var(--ui-chkc-fill); box-shadow: none; }
.ui-chkc__input:focus-visible + .ui-chkc__box { outline: 2px solid var(--ui-chkc-focus); outline-offset: 2px; }
.ui-chkc[data-invalid] .ui-chkc__input:not(:checked) + .ui-chkc__box { box-shadow: inset 0 0 0 1px var(--ui-chkc-danger); }

/* The check draws itself; the dash grows from the middle */
.ui-chkc__mark { display: block; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.ui-chkc__tick, .ui-chkc__dash { stroke-dasharray: 1; stroke-dashoffset: 1; }
.ui-chkc__input:checked:not(:indeterminate) + .ui-chkc__box .ui-chkc__tick { stroke-dashoffset: 0; transition: stroke-dashoffset 260ms 40ms var(--ui-chkc-ease); }
.ui-chkc__input:indeterminate + .ui-chkc__box .ui-chkc__dash { stroke-dashoffset: 0; transition: stroke-dashoffset 200ms var(--ui-chkc-ease); }

.ui-chkc__text { display: grid; min-width: 0; }
.ui-chkc__label { color: var(--ui-chkc-ink); overflow-wrap: anywhere; }
.ui-chkc__desc { font-size: 12px; line-height: 16px; color: var(--ui-chkc-subtle); overflow-wrap: anywhere; }
.ui-chkc__error { margin: 0 0 0 26px; font-size: 12px; line-height: 16px; color: var(--ui-chkc-danger); overflow-wrap: anywhere; animation: ui-chkc-message 260ms var(--ui-chkc-ease); }

/* Card: a bordered row, clickable as a whole – a soft shadow on hover; checked, it takes a faint gray fill (no dark edge) */
.ui-chkc[data-variant="card"] .ui-chkc__row {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--ui-chkc-surface);
  box-shadow: var(--ui-chkc-card-shadow);
  transition: box-shadow 200ms ease, background-color 200ms ease;
}
.ui-chkc[data-variant="card"]:not([data-disabled]) .ui-chkc__row:hover { box-shadow: var(--ui-chkc-card-shadow-hover); }
.ui-chkc[data-variant="card"] .ui-chkc__row:has(.ui-chkc__input:checked) { background: var(--ui-chkc-card-wash); box-shadow: var(--ui-chkc-card-shadow-on); }
.ui-chkc[data-variant="card"]:not([data-disabled]) .ui-chkc__row:has(.ui-chkc__input:checked):hover { box-shadow: var(--ui-chkc-card-shadow-hover); }
.ui-chkc[data-variant="card"] .ui-chkc__label { font-weight: 500; }
.ui-chkc[data-variant="card"] .ui-chkc__error { margin-left: 2px; }

/* Touch screens: 16px text and a bigger box */
@media (pointer: coarse) {
  .ui-chkc { font-size: 15px; line-height: 22px; }
  .ui-chkc__control { width: 20px; height: 22px; }
  .ui-chkc__box { width: 20px; height: 20px; border-radius: 5.5px; }
  .ui-chkc__mark { width: 18px; height: 18px; }
}

@keyframes ui-chkc-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-chkc *, .ui-chkc__row { transition-duration: 1ms !important; animation-duration: 1ms !important; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-chkc {
  --ui-chkc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-chkc-subtle: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-chkc-surface: var(--sb-surface, #1e1e20);
  --ui-chkc-edge: var(--sb-border-strong, rgba(255, 255, 255, 0.22));
  --ui-chkc-edge-hover: rgba(255, 255, 255, 0.36);
  --ui-chkc-fill: var(--sb-primary, rgba(254, 254, 254, 0.9));
  --ui-chkc-on-fill: var(--sb-on-primary, #18181a);
  --ui-chkc-card-shadow: 0 0 0 0.5px var(--sb-border, rgba(254, 254, 254, 0.14)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-chkc-card-shadow-hover: 0 0 0 0.5px rgba(255, 255, 255, 0.16), 0 6px 14px -6px rgba(0, 0, 0, 0.45);
  --ui-chkc-card-shadow-on: 0 0 0 0.5px rgba(255, 255, 255, 0.18), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-chkc-card-wash: rgba(255, 255, 255, 0.045);
  --ui-chkc-danger: var(--sb-danger, #fd8b78);
  --ui-chkc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
}</style>
