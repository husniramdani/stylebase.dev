<!--
  Text Field – a self-contained Svelte 5 component, clean style.
  One input for every form: a label, an optional hint, prefix and suffix text or icons, a clear, reveal or copy
  button, a character count and an error that takes the hint's place. White with a hairline shadow; focus only
  firms up the edge – no ring. Use bind:value, or leave it unbound and set defaultValue.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";

  export type TextFieldProps = Omit<HTMLInputAttributes, "size" | "prefix" | "value" | "defaultValue"> & {
    /** Shown above the field and tied to it */
    label?: string | Snippet;
    /** A quiet line under the field – the error takes its place while there is one */
    hint?: string | Snippet;
    /** Marks the field invalid and shows this under it, in place of the hint */
    error?: boolean | string | Snippet;
    /** Text or an icon inside the field, before the value – e.g. "https://" or a search icon */
    prefix?: string | Snippet;
    /** Text or an icon inside the field, after the value – e.g. ".acme.app" or "USD" */
    suffix?: string | Snippet;
    /** sm 28 · md 32 · lg 36 high */
    size?: "sm" | "md" | "lg";
    /** "Optional" next to the label */
    optional?: boolean;
    /** A small × that empties the field while it has a value */
    clearable?: boolean;
    /** A copy button – for API keys, links and IDs, usually with readonly */
    copyable?: boolean;
    /** Shows "12/40" under the field; needs maxlength */
    counter?: boolean;
    /** The text – use bind:value for two-way binding */
    value?: string | number | null;
    /** Starting text when value isn't set */
    defaultValue?: string | number | null;
    /** Called with the new text on every edit, the × and Esc included */
    onValueChange?: (value: string) => void;
    /** Called after the × emptied the field (oninput and onValueChange fire too) */
    onClear?: () => void;
    /** Extra class on the input itself; class goes on the wrapper */
    inputClass?: string;
    /** The underlying <input>, for focus or measuring */
    ref?: HTMLInputElement | null;
  };

  const SIZES = ["sm", "md", "lg"];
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
    prefix,
    suffix,
    size = "md",
    optional = false,
    clearable = false,
    copyable = false,
    counter = false,
    onValueChange,
    onClear,
    onkeydown,
    oninput,
    class: className,
    inputClass,
    id,
    type = "text",
    value = $bindable(),
    defaultValue,
    disabled,
    readonly,
    maxlength,
    ref = $bindable(null),
    "aria-describedby": describedBy,
    ...rest
  }: TextFieldProps = $props();

  const autoId = $props.id();
  const inputId = $derived(id ?? `${autoId}-input`);
  const messageId = `${autoId}-message`;
  const counterId = `${autoId}-count`;

  const controlled = untrack(() => value !== undefined);
  // Unbound, it starts from defaultValue. bind:value writes that into the input, which leaves the caret after the
  // text, so a click on the label continues it
  const start = untrack(() => defaultValue);
  if (!controlled && start != null) value = start;
  // The current text, for the count and the × – bind:value keeps it in step with the input, form.reset() included
  const text = $derived(value != null ? String(value) : "");

  // The value attribute, which form.reset() goes back to: bound from outside it follows the text, so a reset keeps it;
  // unbound it holds defaultValue, like a plain input
  $effect(() => {
    const start = controlled ? value : defaultValue;
    if (ref && start != null) ref.defaultValue = String(start);
  });

  const isPassword = $derived(type === "password");
  let revealed = $state(false);
  let copied = $state(false);
  let copyTimer = 0;
  $effect(() => () => window.clearTimeout(copyTimer));

  const invalid = $derived(Boolean(error) || rest["aria-invalid"] === true || rest["aria-invalid"] === "true");
  // Only text or snippets count – error={true} marks the field invalid without leaving an empty line
  const message = $derived(shows(error) ? (error as string | Snippet) : shows(hint) ? hint : null);
  const showCount = $derived(counter && typeof maxlength === "number");
  // Without a label, the placeholder names the field for screen readers
  const fallbackName = $derived(
    label == null && !rest["aria-label"] && !rest["aria-labelledby"] && typeof rest.placeholder === "string"
      ? rest.placeholder
      : undefined
  );
  const showClear = $derived(clearable && !disabled && !readonly && text.length > 0);
  const scale = $derived(SIZES.includes(size) ? size : "md");

  const clear = () => {
    const el = ref;
    if (!el) return;
    // Empties it the way typing would, so bind:value, oninput and onValueChange run too
    el.value = "";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.focus();
    onClear?.();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // No clipboard (an insecure page or a denied permission): select the text, so ⌘C works
      ref?.select();
      return;
    }
    copied = true;
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => (copied = false), 1600);
  };
</script>

<!-- Written without whitespace between tags, so no stray text nodes end up in the parts -->
{#snippet node(content: string | Snippet)}{#if typeof content === "function"}{@render content()}{:else}{content}{/if}{/snippet}

<div
  class={["ui-tfc", className]}
  data-size={scale}
  data-invalid={invalid || undefined}
  data-disabled={disabled || undefined}
  data-readonly={readonly || undefined}
>
  {#if label != null}
    <div class="ui-tfc__head">
      <label class="ui-tfc__label" for={inputId}>{@render node(label)}</label>
      {#if optional}<span class="ui-tfc__optional">Optional</span>{/if}
    </div>
  {/if}
  <!-- A click anywhere on the box – the prefix, the padding – puts the caret in the input. Keyboard users reach the
  input itself, so the box needs no role (and has none in the React version) -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="ui-tfc__box"
    onpointerdown={(event) => {
      if (event.target === ref || (event.target as HTMLElement).closest("button")) return;
      event.preventDefault();
      ref?.focus();
    }}
  >
    {#if prefix != null}
      <!-- Long text is cut at its start – the part next to the value is the one that matters -->
      <span class="ui-tfc__affix" data-side="start"
        >{#if typeof prefix === "string"}<span class="ui-tfc__affix-text">{prefix}</span>{:else}{@render prefix()}{/if}</span
      >
    {/if}
    <input
      {...rest}
      bind:this={ref}
      bind:value
      id={inputId}
      class={["ui-tfc__input", inputClass]}
      type={isPassword && revealed ? "text" : type}
      {disabled}
      {readonly}
      {maxlength}
      aria-label={rest["aria-label"] ?? fallbackName}
      aria-invalid={invalid || undefined}
      aria-describedby={[describedBy, message ? messageId : null, showCount ? counterId : null].filter(Boolean).join(" ") ||
        undefined}
      dir={rest.dir ?? "auto"}
      data-revealed={isPassword ? (revealed ? "true" : "false") : undefined}
      onkeydown={(event) => {
        // Esc empties a clearable field, like a search field on macOS and iOS
        if (event.key === "Escape" && showClear) {
          event.preventDefault();
          clear();
        }
        onkeydown?.(event);
      }}
      oninput={(event) => {
        oninput?.(event);
        onValueChange?.(event.currentTarget.value);
      }}
    />
    {#if suffix != null}<span class="ui-tfc__affix" data-side="end">{@render node(suffix)}</span>{/if}
    {#if showClear}
      <button type="button" class="ui-tfc__action" aria-label="Clear" tabindex={-1} onclick={clear}>
        <!-- Icons: Hugeicons Free (MIT), drawn at 16px -->
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path
            d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm3.53 12.22a.75.75 0 1 1-1.06 1.06L12 13.06l-2.47 2.47a.75.75 0 0 1-1.06-1.06L10.94 12 8.47 9.53a.75.75 0 0 1 1.06-1.06L12 10.94l2.47-2.47a.75.75 0 1 1 1.06 1.06L13.06 12l2.47 2.47Z"
          />
        </svg>
      </button>
    {/if}
    {#if isPassword && !disabled}
      <!-- UI SDK's toggle keeps the pressed state -->
      <Toggle bind:pressed={() => revealed, (on) => (revealed = on)}
        >{#snippet render({ props: part })}<button
            {...bare(part)}
            type="button"
            class="ui-tfc__action"
            aria-label={revealed ? "Hide password" : "Show password"}
          >
            {#key revealed}
              <span class="ui-tfc__swap">
                {#if revealed}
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
                    <path
                      d="M19.439 15.439c.996-.91 1.719-1.82 2.105-2.36.304-.426.456-.64.456-.955 0-.316-.152-.529-.456-.955C20.178 9.253 16.689 5.124 12 5.124c-.908 0-1.77.155-2.582.418M6.74 6.869c-2.09 1.267-3.6 3.083-4.284 4.04-.304.426-.456.64-.456.955 0 .316.152.529.456.955C3.822 14.735 7.311 18.864 12 18.864c2.008 0 3.786-.757 5.26-1.746"
                    />
                    <path d="M9.858 10a2.98 2.98 0 0 0-.858 2.124 3 3 0 0 0 5.124 2.12M3 3l18 18" />
                  </svg>
                {:else}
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
                    <path
                      d="M21.544 11.045C21.848 11.471 22 11.685 22 12c0 .316-.152.529-.456.955C20.178 14.871 16.689 19 12 19c-4.69 0-8.178-4.13-9.544-6.045C2.152 12.529 2 12.315 2 12c0-.316.152-.529.456-.955C3.822 9.129 7.311 5 12 5c4.69 0 8.178 4.13 9.544 6.045Z"
                    />
                    <path d="M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z" />
                  </svg>
                {/if}
              </span>
            {/key}
          </button
        >{/snippet}</Toggle
      >
    {/if}
    {#if copyable}
      <button
        type="button"
        class="ui-tfc__action"
        data-copied={copied || undefined}
        aria-label={copied ? "Copied" : "Copy"}
        onclick={copy}
        disabled={disabled || !text}
      >
        {#key copied}
          <span class="ui-tfc__swap">
            {#if copied}
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path class="ui-tfc__check" d="M5 12.5 9.5 17 19 7" pathLength={1} />
              </svg>
            {:else}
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
                <path
                  d="M9 15c0-2.828 0-4.243.879-5.121C10.757 9 12.172 9 15 9h1c2.828 0 4.243 0 5.121.879C22 10.757 22 12.172 22 15v1c0 2.828 0 4.243-.879 5.121C20.243 22 18.828 22 16 22h-1c-2.828 0-4.243 0-5.121-.879C9 20.243 9 18.828 9 16v-1Z"
                />
                <path
                  d="M17 9c-.003-2.957-.047-4.489-.908-5.538a4 4 0 0 0-.554-.554C14.43 2 12.788 2 9.5 2c-3.287 0-4.931 0-6.038.908a4 4 0 0 0-.554.554C2 4.57 2 6.212 2 9.5c0 3.287 0 4.931.908 6.038a4 4 0 0 0 .554.554c1.05.86 2.58.906 5.538.908"
                />
              </svg>
            {/if}
          </span>
        {/key}
      </button>
      <span class="ui-tfc__sr" role="status">{copied ? "Copied" : ""}</span>
    {/if}
  </div>
  {#if message || showCount}
    <div class="ui-tfc__foot">
      <!-- The error swaps in where the hint was, so the form below doesn't move -->
      {#key shows(error)}
        <p class="ui-tfc__message" id={messageId} dir="auto" aria-live={shows(error) ? "polite" : undefined}
          >{#if message}{@render node(message)}{/if}</p
        >
      {/key}
      {#if showCount && typeof maxlength === "number"}
        <!-- One text node per part, as in the React version, so the digits are shaped the same -->
        <span
          class="ui-tfc__count"
          id={counterId}
          data-full={text.length === maxlength || undefined}
          data-over={text.length > maxlength || undefined}
          >{#each [text.length, "/", maxlength] as part, i (i)}{part}{/each}</span
        >
      {/if}
    </div>
  {/if}
</div>

<style>:global {
/* Colors and motion as variables – override them on .ui-tfc (see Theming in the docs) */
.ui-tfc {
  --ui-tfc-title: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-tfc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-tfc-muted: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-tfc-subtle: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-tfc-faint: var(--sb-placeholder, rgba(2, 2, 2, 0.3));
  --ui-tfc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-tfc-surface: var(--sb-surface, #fefefe);
  --ui-tfc-wash: rgba(0, 0, 0, 0.04);
  --ui-tfc-readonly: rgba(0, 0, 0, 0.02);
  --ui-tfc-shadow: 0 0 0 0.5px var(--sb-border, rgba(2, 2, 2, 0.08)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-tfc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(1, 1, 1, 0.13)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-tfc-shadow-focus: 0 0 0 1px var(--sb-border-strong, rgba(0, 0, 0, 0.28)), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-tfc-danger: var(--sb-danger, #c5300b);
  --ui-tfc-danger-edge: color-mix(in srgb, var(--sb-red, #ef4636) 55%, transparent);
  --ui-tfc-danger-edge-focus: rgba(229, 72, 77, 0.8);
  --ui-tfc-success: var(--sb-success, #1f8c50);
  --ui-tfc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-tfc-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --h: 32px;
  --px: 10px;
  --fs: 13px;
  --radius: var(--sb-radius, 7px);

  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-tfc-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-tfc[data-size="sm"] { --h: 28px; --px: 8px; --fs: 13px; --radius: calc(var(--sb-radius, 7px) - 1px); }
.ui-tfc[data-size="lg"] { --h: 36px; --px: 12px; --fs: 14px; --radius: calc(var(--sb-radius, 7px) + 1px); }
/* Touch screens: a comfortable tap height, and 16px text so iOS doesn't zoom in on focus */
@media (pointer: coarse) {
  .ui-tfc { --fs: 16px; }
  .ui-tfc[data-size="sm"] { --h: 34px; }
  .ui-tfc[data-size="md"] { --h: 38px; }
  .ui-tfc[data-size="lg"] { --h: 40px; }
}

.ui-tfc__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.ui-tfc__label { min-width: 0; font-weight: 500; color: var(--ui-tfc-title); overflow-wrap: anywhere; cursor: default; }
.ui-tfc__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-tfc-subtle); }

/* The box: white, a hairline shadow as its edge; hover and focus only make that edge firmer */
.ui-tfc__box {
  display: flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  height: var(--h);
  min-width: 0;
  padding-block: 0;
  padding-inline: var(--px) calc(var(--px) - 4px);
  border-radius: var(--radius);
  background: var(--ui-tfc-surface);
  box-shadow: var(--ui-tfc-shadow);
  cursor: text;
  transition: box-shadow 140ms ease, background-color 140ms ease;
}
/* Without a button at the end, both sides sit at the same distance */
.ui-tfc__box:not(:has(.ui-tfc__action)) { padding-inline-end: var(--px); }
.ui-tfc__box:hover { box-shadow: var(--ui-tfc-shadow-hover); }
.ui-tfc__box:focus-within { box-shadow: var(--ui-tfc-shadow-focus); }
.ui-tfc[data-invalid] .ui-tfc__box { box-shadow: 0 0 0 1px var(--ui-tfc-danger-edge), 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
.ui-tfc[data-invalid] .ui-tfc__box:focus-within { box-shadow: 0 0 0 1px var(--ui-tfc-danger-edge-focus), 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
.ui-tfc[data-readonly] .ui-tfc__box { background: var(--ui-tfc-readonly); box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.08); cursor: default; }
.ui-tfc[data-disabled] .ui-tfc__box { background: var(--ui-tfc-readonly); box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06); cursor: not-allowed; }
.ui-tfc[data-disabled] { opacity: 0.55; }
.ui-tfc[data-invalid] .ui-tfc__box { animation: ui-tfc-nudge 320ms var(--ui-tfc-ease); }

.ui-tfc__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: var(--fs);
  color: var(--ui-tfc-ink);
  text-overflow: ellipsis;
  -webkit-appearance: none;
  appearance: none;
}
/* Next to a prefix or suffix the value keeps at least 6em – they shrink first */
.ui-tfc__box:has(> .ui-tfc__affix) .ui-tfc__input { flex: 1 0 6em; min-width: 6em; }
.ui-tfc__input::placeholder { color: var(--ui-tfc-faint); opacity: 1; }
.ui-tfc__input:disabled { cursor: not-allowed; }
.ui-tfc__input[type="search"]::-webkit-search-cancel-button { display: none; }
.ui-tfc__input[type="number"] { -moz-appearance: textfield; appearance: textfield; font-variant-numeric: tabular-nums; }
.ui-tfc__input[type="number"]::-webkit-inner-spin-button,
.ui-tfc__input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
/* Revealing a password: the characters come out of a short blur */
.ui-tfc__input[data-revealed] { animation: ui-tfc-reveal 260ms var(--ui-tfc-ease); }
.ui-tfc__input[data-revealed="false"] { animation-name: ui-tfc-reveal-hide; }

/* Prefix and suffix: quiet text or an icon inside the box */
.ui-tfc__affix {
  display: inline-flex;
  flex: 0 1 auto;
  align-items: center;
  min-width: 0;
  max-width: 70%;
  font-size: var(--fs);
  color: var(--ui-tfc-subtle);
  white-space: nowrap;
  user-select: none;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* Text right against the value, as if it were part of it ("https://" + "acme") */
.ui-tfc__affix[data-side="start"] { margin-inline-end: -6px; }
.ui-tfc__affix[data-side="end"] { max-width: 40%; margin-inline-start: -6px; }
/* A long prefix loses its start: "…/workspaces/" stays next to the value */
.ui-tfc__affix-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-tfc__affix[data-side="start"]:dir(ltr) .ui-tfc__affix-text { direction: rtl; text-align: left; }
.ui-tfc__affix[data-side="start"]:dir(ltr) .ui-tfc__affix-text::after { content: "\200E"; }
/* An icon keeps its distance */
.ui-tfc__affix[data-side]:has(> svg) { margin: 0; color: var(--ui-tfc-icon); }
.ui-tfc__affix > svg { display: block; width: 16px; height: 16px; flex: none; }

/* Clear, reveal and copy: small ghost buttons at the end */
.ui-tfc__action {
  display: grid;
  place-items: center;
  flex: none;
  width: calc(var(--h) - 8px);
  height: calc(var(--h) - 8px);
  position: relative;
  max-width: 26px;
  max-height: 26px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--ui-tfc-icon);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-tfc__action + .ui-tfc__action { margin-left: -4px; }
/* Touch screens: bigger buttons and a hit area that reaches past them */
@media (pointer: coarse) {
  .ui-tfc__action { width: 32px; height: 32px; max-width: none; max-height: none; }
  .ui-tfc__action::before { content: ""; position: absolute; inset: -4px; }
}
.ui-tfc__action:hover:not(:disabled) { background: var(--ui-tfc-wash); color: var(--ui-tfc-ink); }
.ui-tfc__action:focus-visible { outline: 2px solid var(--ui-tfc-focus); outline-offset: -2px; }
.ui-tfc__action:disabled { opacity: 0.4; cursor: default; }
.ui-tfc__action[data-copied] { color: var(--ui-tfc-success); }
.ui-tfc__action svg { display: block; }
.ui-tfc__swap { display: grid; animation: ui-tfc-swap 280ms var(--ui-tfc-ease); }
.ui-tfc__check { stroke-dasharray: 1; animation: ui-tfc-draw 320ms 60ms var(--ui-tfc-ease) both; }

/* Under the field: the hint, or the error in its place, and the count */
.ui-tfc__foot { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.ui-tfc__message {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--ui-tfc-subtle);
  overflow-wrap: anywhere;
  animation: ui-tfc-message 260ms var(--ui-tfc-ease);
}
.ui-tfc[data-invalid] .ui-tfc__message { color: var(--ui-tfc-danger); }
.ui-tfc__count { flex: none; margin-left: auto; font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; color: var(--ui-tfc-faint); transition: color 140ms ease; }
.ui-tfc__count[data-over] { color: var(--ui-tfc-danger); }
.ui-tfc__sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.ui-tfc__count[data-full] { color: var(--ui-tfc-muted); }

@keyframes ui-tfc-nudge {
  30% { transform: translateX(-3px); }
  65% { transform: translateX(2px); }
}
@keyframes ui-tfc-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}
@keyframes ui-tfc-reveal {
  from { filter: blur(4px); opacity: 0.4; }
}
@keyframes ui-tfc-reveal-hide {
  from { filter: blur(3px); opacity: 0.5; }
}
@keyframes ui-tfc-swap {
  from { opacity: 0; transform: scale(0.6); filter: blur(2px); }
}
@keyframes ui-tfc-draw {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-tfc *, .ui-tfc[data-invalid] .ui-tfc__box { animation-duration: 1ms !important; }
  .ui-tfc__box { transition-duration: 1ms; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-tfc {
  --ui-tfc-title: var(--sb-main, rgba(255, 255, 255, 0.92));
  --ui-tfc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-tfc-muted: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-tfc-subtle: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-tfc-faint: var(--sb-placeholder, rgba(254, 254, 254, 0.3));
  --ui-tfc-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-tfc-surface: var(--sb-surface, #1e1e20);
  --ui-tfc-wash: rgba(255, 255, 255, 0.07);
  --ui-tfc-readonly: rgba(255, 255, 255, 0.03);
  --ui-tfc-shadow: 0 0 0 0.5px var(--sb-border, rgba(254, 254, 254, 0.14)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tfc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(253, 253, 253, 0.2)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tfc-shadow-focus: 0 0 0 1px var(--sb-border-strong, rgba(255, 255, 255, 0.3)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tfc-danger: var(--sb-danger, #fd8b78);
  --ui-tfc-danger-edge: color-mix(in srgb, var(--sb-red, #fe6a60) 50%, transparent);
  --ui-tfc-danger-edge-focus: rgba(255, 99, 105, 0.75);
  --ui-tfc-success: var(--sb-success, #7ecda0);
  --ui-tfc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-tfc[data-readonly] .ui-tfc__box,
:where(.dark, [data-theme="dark"]) .ui-tfc[data-disabled] .ui-tfc__box { box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.12); }
}</style>
