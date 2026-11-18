<!--
  Text Area – a self-contained Svelte 5 component, clean style.
  The multi-line twin of the Text Field: a label, a hint the error takes the place of, a character count, a box that
  grows with the text between minRows and maxRows (then scrolls), an optional button that gives it more room and
  ⌘/Ctrl+Enter to send. White with a hairline shadow; focus only firms up the edge – no ring.
  Use bind:value, or leave it unbound and set defaultValue.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLTextareaAttributes } from "svelte/elements";

  export type TextAreaProps = Omit<HTMLTextareaAttributes, "rows" | "value" | "defaultValue"> & {
    /** Shown above the field and tied to it */
    label?: string | Snippet;
    /** A quiet line under the field – the error takes its place while there is one */
    hint?: string | Snippet;
    /** Marks the field invalid and shows this under it, in place of the hint */
    error?: boolean | string | Snippet;
    /** "Optional" next to the label */
    optional?: boolean;
    /** Shows "120/2000" under the field; needs maxlength */
    counter?: boolean;
    /** Height when empty, in lines */
    minRows?: number;
    /** It grows with the text up to this many lines, then scrolls */
    maxRows?: number;
    /** A small button in the corner that gives the field more room (expandedRows) and back */
    expandable?: boolean;
    /** Lines while expanded */
    expandedRows?: number;
    /** More room or not – use bind:expanded to control it from outside */
    expanded?: boolean;
    /** Called with the new state when the button gives more or less room */
    onExpandedChange?: (expanded: boolean) => void;
    /** ⌘/Ctrl+Enter – e.g. save or send without leaving the keyboard */
    onSubmitShortcut?: (value: string) => void;
    /** The text – use bind:value for two-way binding */
    value?: string | null;
    /** Starting text when value isn't set */
    defaultValue?: string | null;
    /** Called with the new text on every edit */
    onValueChange?: (value: string) => void;
    /** Extra class on the textarea itself; class goes on the wrapper */
    inputClass?: string;
    /** The underlying <textarea>, for focus or measuring */
    ref?: HTMLTextAreaElement | null;
  };

  /** Text or a snippet – not true, false, null or an empty string */
  const shows = (v: unknown) => v != null && typeof v !== "boolean" && v !== "";
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { Toggle } from "@ui-sdk/svelte/toggle";

  /** UI SDK's props for a part without its data-* attributes, which Stylebase doesn't use */
  const bare = <T extends object>(props: T): T => {
    const out: Record<PropertyKey, unknown> = {};
    for (const key of Reflect.ownKeys(props))
      if (typeof key !== "string" || !key.startsWith("data-")) out[key] = (props as Record<PropertyKey, unknown>)[key];
    return out as T;
  };

  let {
    label,
    hint,
    error,
    optional = false,
    counter = false,
    minRows = 3,
    maxRows = 10,
    expandable = false,
    expandedRows = 16,
    expanded = $bindable(),
    onExpandedChange,
    onSubmitShortcut,
    onValueChange,
    class: className,
    inputClass,
    id,
    value = $bindable(),
    defaultValue,
    oninput,
    onkeydown,
    disabled,
    readonly,
    maxlength,
    ref = $bindable(null),
    "aria-describedby": describedBy,
    ...rest
  }: TextAreaProps = $props();

  const autoId = $props.id();
  const inputId = $derived(id ?? `${autoId}-input`);
  const messageId = `${autoId}-message`;
  const counterId = `${autoId}-count`;

  // Bound from outside, the textarea's default text follows the value, so form.reset() keeps it; unbound, it holds
  // defaultValue and the field keeps its own text, like a plain textarea
  const controlled = untrack(() => value !== undefined);
  // The current text, for the count and the height – bind:value keeps it in step with the field, form.reset() included
  const text = $derived(value != null ? String(value) : "");
  // Unbound, the default text is written again whenever the text changes, as the React version does on each render:
  // after form.reset() the field counts as unedited, so this also puts the caret back at the start
  $effect(() => {
    void text;
    if (!controlled && ref && defaultValue != null) ref.defaultValue = String(defaultValue);
  });

  const open = $derived(expandable && (expanded ?? false));
  // The height glides only when the room changes on purpose – never while typing
  let gliding = $state(false);
  let glideTimer = 0;
  $effect(() => () => window.clearTimeout(glideTimer));

  const invalid = $derived(Boolean(error) || rest["aria-invalid"] === true || rest["aria-invalid"] === "true");
  const message = $derived(shows(error) ? (error as string | Snippet) : shows(hint) ? hint : null);
  const showCount = $derived(counter && typeof maxlength === "number");
  const fallbackName = $derived(
    label == null && !rest["aria-label"] && !rest["aria-labelledby"] && typeof rest.placeholder === "string"
      ? rest.placeholder
      : undefined
  );

  // Fits the height to the text: at least minRows (expandedRows while expanded), at most maxRows, then it scrolls
  const fit = () => {
    const el = ref;
    if (!el) return;
    const cs = getComputedStyle(el);
    const line = parseFloat(cs.lineHeight) || 20;
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const min = (open ? Math.max(expandedRows, minRows) : minRows) * line + pad;
    const max = (open ? Math.max(expandedRows, maxRows) : Math.max(maxRows, minRows)) * line + pad;
    const before = el.style.height;
    el.style.height = "auto";
    const needed = el.scrollHeight;
    const next = Math.min(Math.max(needed, min), max);
    // Back to the old height and a read, so a glide starts from there and not from "auto"
    el.style.height = before;
    void el.offsetHeight;
    el.style.height = `${next}px`;
    el.style.overflowY = needed > max + 1 ? "auto" : "hidden";
  };

  // Runs after the DOM update, before the paint – again whenever the text, the room or the row limits change
  $effect(() => {
    void [text, open, minRows, maxRows, expandedRows];
    untrack(fit);
  });

  // A narrower or wider field wraps differently – measure again
  $effect(() => {
    const el = ref;
    if (!el || typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    // A new text size (a touch screen, a zoom) changes the line height too
    const mq = window.matchMedia("(pointer: coarse)");
    mq.addEventListener("change", fit);
    ro.observe(el);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", fit);
    };
  });

  const toggle = () => {
    const next = !open;
    gliding = true;
    window.clearTimeout(glideTimer);
    glideTimer = window.setTimeout(() => (gliding = false), 320);
    expanded = next;
    onExpandedChange?.(next);
  };
</script>

<!-- Written without whitespace between tags, so no stray text nodes end up in the parts -->
{#snippet node(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

<div
  class={["ui-tac", className]}
  data-invalid={invalid || undefined}
  data-disabled={disabled || undefined}
  data-readonly={readonly || undefined}
  data-expandable={expandable || undefined}
>
  {#if label != null}
    <div class="ui-tac__head">
      <label class="ui-tac__label" for={inputId}>{@render node(label)}</label>
      {#if optional}<span class="ui-tac__optional">Optional</span>{/if}
    </div>
  {/if}
  <div class="ui-tac__box">
    <textarea
      {...rest}
      bind:this={ref}
      bind:value
      defaultValue={controlled ? value : defaultValue}
      id={inputId}
      class={["ui-tac__input", inputClass]}
      rows={minRows}
      {disabled}
      {readonly}
      {maxlength}
      dir={rest.dir ?? "auto"}
      aria-label={rest["aria-label"] ?? fallbackName}
      aria-invalid={invalid || undefined}
      aria-describedby={[describedBy, message ? messageId : null, showCount ? counterId : null].filter(Boolean).join(" ") ||
        undefined}
      aria-keyshortcuts={onSubmitShortcut ? "Meta+Enter Control+Enter" : rest["aria-keyshortcuts"]}
      data-gliding={gliding || undefined}
      oninput={(event) => {
        oninput?.(event);
        onValueChange?.(event.currentTarget.value);
      }}
      onkeydown={(event) => {
        if (onSubmitShortcut && event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.isComposing) {
          event.preventDefault();
          onSubmitShortcut(event.currentTarget.value);
        }
        onkeydown?.(event);
      }}
    ></textarea>
    {#if expandable && !disabled}
      <!-- UI SDK's toggle keeps the pressed state -->
      <Toggle bind:pressed={() => open, () => {}} onPressedChange={toggle}
        >{#snippet render({ props: part })}<button
            {...bare(part)}
            type="button"
            class="ui-tac__expand"
            aria-label={open ? "Less room" : "More room"}
            aria-controls={inputId}
          >
            {#key open}
              <span class="ui-tac__swap">
                <!-- Icons: Hugeicons Free (MIT), drawn at 16px -->
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  {#if open}
                    <path d="M14.5 5v4.5H19M14.5 9.5 20 4M9.5 19v-4.5H5M9.5 14.5 4 20" />
                  {:else}
                    <path d="M16.5 3h4.5v4.5M21 3l-6 6M7.5 21H3v-4.5M3 21l6-6" />
                  {/if}
                </svg>
              </span>
            {/key}
          </button
        >{/snippet}</Toggle
      >
    {/if}
  </div>
  {#if message || showCount}
    <div class="ui-tac__foot">
      <!-- The error swaps in where the hint was, so the form below doesn't move -->
      {#key shows(error)}
        <p class="ui-tac__message" id={messageId} dir="auto" aria-live={shows(error) ? "polite" : undefined}
          >{#if message}{@render node(message)}{/if}</p
        >
      {/key}
      {#if showCount && typeof maxlength === "number"}
        <!-- One text node per part, as in the React version, so the digits are shaped the same -->
        <span
          class="ui-tac__count"
          id={counterId}
          data-full={text.length === maxlength || undefined}
          data-over={text.length > maxlength || undefined}
          >{#each [text.length.toLocaleString(), "/", maxlength.toLocaleString()] as part, i (i)}{part}{/each}</span
        >
      {/if}
    </div>
  {/if}
</div>

<style>:global {
/* Colors and motion as variables – override them on .ui-tac (see Theming in the docs) */
.ui-tac {
  --ui-tac-title: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-tac-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-tac-muted: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-tac-subtle: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-tac-faint: var(--sb-placeholder, rgba(2, 2, 2, 0.3));
  --ui-tac-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-tac-surface: var(--sb-surface, #fefefe);
  --ui-tac-wash: rgba(0, 0, 0, 0.04);
  --ui-tac-readonly: rgba(0, 0, 0, 0.02);
  --ui-tac-shadow: 0 0 0 0.5px var(--sb-border, rgba(2, 2, 2, 0.08)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-tac-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(1, 1, 1, 0.13)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-tac-shadow-focus: 0 0 0 1px var(--sb-border-strong, rgba(0, 0, 0, 0.28)), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-tac-danger: var(--sb-danger, #c5300b);
  --ui-tac-danger-edge: color-mix(in srgb, var(--sb-red, #ef4636) 55%, transparent);
  --ui-tac-danger-edge-focus: rgba(229, 72, 77, 0.8);
  --ui-tac-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-tac-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --fs: 13px;
  --lh: 20px;

  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-tac-ink);
  -webkit-font-smoothing: antialiased;
}
/* Touch screens: 16px text, so iOS doesn't zoom in on focus */
@media (pointer: coarse) {
  .ui-tac { --fs: 16px; --lh: 24px; }
}

.ui-tac__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.ui-tac__label { min-width: 0; font-weight: 500; color: var(--ui-tac-title); overflow-wrap: anywhere; cursor: default; }
.ui-tac__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-tac-subtle); }

/* The box: white, a hairline shadow as its edge; hover and focus only make that edge firmer */
.ui-tac__box {
  position: relative;
  display: flex;
  min-width: 0;
  border-radius: var(--sb-radius, 8px);
  background: var(--ui-tac-surface);
  box-shadow: var(--ui-tac-shadow);
  cursor: text;
  transition: box-shadow 140ms ease, background-color 140ms ease;
}
.ui-tac__box:hover { box-shadow: var(--ui-tac-shadow-hover); }
.ui-tac__box:focus-within { box-shadow: var(--ui-tac-shadow-focus); }
.ui-tac[data-invalid] .ui-tac__box { box-shadow: 0 0 0 1px var(--ui-tac-danger-edge), 0 1px 2px 0 rgba(0, 0, 0, 0.05); animation: ui-tac-nudge 320ms var(--ui-tac-ease); }
.ui-tac[data-invalid] .ui-tac__box:focus-within { box-shadow: 0 0 0 1px var(--ui-tac-danger-edge-focus), 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
.ui-tac[data-readonly] .ui-tac__box { background: var(--ui-tac-readonly); box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.08); cursor: default; }
.ui-tac[data-disabled] .ui-tac__box { background: var(--ui-tac-readonly); box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06); cursor: not-allowed; }
.ui-tac[data-disabled] { opacity: 0.55; }

.ui-tac__input {
  display: block;
  flex: 1;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 7px 10px;
  border: 0;
  border-radius: inherit;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: var(--fs);
  line-height: var(--lh);
  color: var(--ui-tac-ink);
  overflow-wrap: anywhere;
  resize: none;
  overflow-y: hidden;
  scrollbar-width: thin;
  -webkit-appearance: none;
  appearance: none;
}
/* The corner button keeps clear of the text */
.ui-tac[data-expandable] .ui-tac__input { padding-inline-end: 36px; }
.ui-tac__input::placeholder { color: var(--ui-tac-faint); opacity: 1; }
.ui-tac__input:disabled { cursor: not-allowed; }
.ui-tac__input[data-gliding] { transition: height 300ms var(--ui-tac-ease); }

/* More room: a small ghost button in the top corner */
.ui-tac__expand {
  position: absolute;
  top: 4px;
  inset-inline-end: 4px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--ui-tac-icon);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-tac__expand:hover { background: var(--ui-tac-wash); color: var(--ui-tac-ink); }
.ui-tac__expand:focus-visible { outline: 2px solid var(--ui-tac-focus); outline-offset: -2px; }
.ui-tac__expand svg { display: block; }
.ui-tac__swap { display: grid; animation: ui-tac-swap 280ms var(--ui-tac-ease); }
@media (pointer: coarse) {
  .ui-tac__expand { width: 32px; height: 32px; }
  .ui-tac__expand::before { content: ""; position: absolute; inset: -4px; }
  .ui-tac[data-expandable] .ui-tac__input { padding-inline-end: 42px; }
}

/* Under the field: the hint, or the error in its place, and the count */
.ui-tac__foot { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.ui-tac__message {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--ui-tac-subtle);
  overflow-wrap: anywhere;
  animation: ui-tac-message 260ms var(--ui-tac-ease);
}
.ui-tac[data-invalid] .ui-tac__message { color: var(--ui-tac-danger); }
.ui-tac__count { flex: none; margin-left: auto; font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; color: var(--ui-tac-faint); transition: color 140ms ease; }
.ui-tac__count[data-full] { color: var(--ui-tac-muted); }
.ui-tac__count[data-over] { color: var(--ui-tac-danger); }

@keyframes ui-tac-nudge {
  30% { transform: translateX(-3px); }
  65% { transform: translateX(2px); }
}
@keyframes ui-tac-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}
@keyframes ui-tac-swap {
  from { opacity: 0; transform: scale(0.6); filter: blur(2px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-tac *, .ui-tac[data-invalid] .ui-tac__box { animation-duration: 1ms !important; }
  .ui-tac__box, .ui-tac__input[data-gliding] { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-tac {
  --ui-tac-title: var(--sb-main, rgba(255, 255, 255, 0.92));
  --ui-tac-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-tac-muted: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-tac-subtle: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-tac-faint: var(--sb-placeholder, rgba(254, 254, 254, 0.3));
  --ui-tac-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-tac-surface: var(--sb-surface, #1e1e20);
  --ui-tac-wash: rgba(255, 255, 255, 0.07);
  --ui-tac-readonly: rgba(255, 255, 255, 0.03);
  --ui-tac-shadow: 0 0 0 0.5px var(--sb-border, rgba(254, 254, 254, 0.14)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tac-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(253, 253, 253, 0.2)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tac-shadow-focus: 0 0 0 1px var(--sb-border-strong, rgba(255, 255, 255, 0.3)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tac-danger: var(--sb-danger, #fd8b78);
  --ui-tac-danger-edge: color-mix(in srgb, var(--sb-red, #fe6a60) 50%, transparent);
  --ui-tac-danger-edge-focus: rgba(255, 99, 105, 0.75);
  --ui-tac-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-tac[data-readonly] .ui-tac__box,
:where(.dark, [data-theme="dark"]) .ui-tac[data-disabled] .ui-tac__box { box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.12); }
}</style>
