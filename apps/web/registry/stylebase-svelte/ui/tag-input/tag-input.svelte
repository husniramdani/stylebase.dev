<!--
  Tag Input – a self-contained Svelte 5 component, clean style.
  Several values in one field, as chips: Enter, comma or Tab adds what you typed, a pasted list becomes many chips at
  once, a value that doesn't pass the check stays in the field with a message, and a duplicate flashes the chip it
  repeats. Backspace on an empty field takes the last chip back into the text; ← and → walk the chips.
  The field has the Text Field's look. The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  export type TagInputProps = {
    /** The chips – use bind:value for two-way binding */
    value?: string[];
    defaultValue?: string[];
    /** Called with the new chips when one is added or removed */
    onValueChange?: (tags: string[]) => void;
    /** Shown above the field and tied to it */
    label?: string | Snippet;
    /** A quiet line under the field – a message takes its place while there is one */
    hint?: string | Snippet;
    /** Marks the field invalid and shows this under it */
    error?: string | Snippet | boolean;
    /** "Optional" next to the label */
    optional?: boolean;
    placeholder?: string;
    /** Checks a value before it becomes a chip: true to accept, or a message that says what's wrong */
    validate?: (tag: string) => true | string;
    /** Cleans a value before it's checked, e.g. trims and lowercases an email (default: trim) */
    normalize?: (tag: string) => string;
    /** Also split on spaces – right for emails and single words, wrong for names with spaces */
    splitOnSpace?: boolean;
    /** At most this many chips */
    max?: number;
    /** A small circle with the first letter on every chip, e.g. for people */
    avatar?: boolean;
    disabled?: boolean;
    /** Sends the chips with a form, as one hidden input per chip */
    name?: string;
    id?: string;
    class?: string;
    "aria-label"?: string;
    /** The text <input>, for focus */
    ref?: HTMLInputElement | null;
  };

  /** Text or a snippet – not true, false, null or an empty string */
  const shows = (v: unknown) => v != null && typeof v !== "boolean" && v !== "";
</script>

<script lang="ts">
  import { untrack } from "svelte";

  let {
    value = $bindable(),
    defaultValue = [],
    onValueChange,
    label,
    hint,
    error,
    optional = false,
    placeholder = "Add…",
    validate,
    normalize = (t) => t.trim(),
    splitOnSpace = false,
    max,
    avatar = false,
    disabled = false,
    name,
    id,
    class: className,
    "aria-label": ariaLabel,
    ref = $bindable(null),
  }: TagInputProps = $props();

  const autoId = $props.id();
  const inputId = $derived(id ?? `${autoId}-input`);
  const labelId = `${autoId}-label`;
  const messageId = `${autoId}-message`;
  const liveId = `${autoId}-live`;

  const own = untrack(() => defaultValue);
  const tags = $derived(value ?? own);
  let draft = $state("");
  let problem = $state("");
  let armed = $state(false);
  let flash = $state<{ tag: string; n: number } | null>(null);
  let said = $state("");
  let box: HTMLDivElement | null = $state(null);

  const full = $derived(max != null && tags.length >= max);
  const shownError = $derived(shows(error) ? (error as string | Snippet) : problem || null);
  const invalid = $derived(Boolean(error) || Boolean(problem));
  const message = $derived(shownError ?? (shows(hint) ? (hint as string | Snippet) : null));
  const split = $derived(splitOnSpace ? /[\s,;]+/ : /[,;\n]+/);

  const set = (next: string[]) => {
    value = next;
    onValueChange?.(next);
  };

  // Adds every good value in the text; whatever doesn't pass stays in the field with a message, ahead of `rest`
  const commit = (text: string, rest = "") => {
    const parts = text.split(split).map(normalize).filter(Boolean);
    if (!parts.length) {
      draft = rest;
      return;
    }
    const added: string[] = [];
    const left: string[] = [];
    let why = "";
    for (const p of parts) {
      const check = validate ? validate(p) : true;
      if (check !== true) {
        left.push(p);
        why ||= check;
      } else if (tags.includes(p) || added.includes(p)) {
        flash = { tag: p, n: Date.now() };
      } else if (max != null && tags.length + added.length >= max) {
        left.push(p);
        why ||= `Up to ${max} at a time.`;
      } else added.push(p);
    }
    if (added.length) {
      set([...tags, ...added]);
      said = added.length === 1 ? `${added[0]} added` : `${added.length} added`;
    }
    draft = [left.join(splitOnSpace ? " " : ", "), rest].filter(Boolean).join(splitOnSpace ? " " : ", ");
    problem = why;
  };

  const remove = (tag: string, focusInput = true) => {
    set(tags.filter((t) => t !== tag));
    said = `${tag} removed`;
    if (focusInput) ref?.focus();
  };

  const chips = () => [...(box?.querySelectorAll<HTMLElement>(".ui-tagc__chip") ?? [])];

  const onKeyDown = (e: KeyboardEvent & { currentTarget: HTMLInputElement }) => {
    if (e.isComposing) return;
    const sep = e.key === "," || e.key === ";" || (splitOnSpace && e.key === " ");
    if ((e.key === "Enter" || e.key === "Tab" || sep) && draft.trim()) {
      e.preventDefault();
      commit(draft);
      return;
    }
    if (sep) {
      e.preventDefault();
      return;
    }
    if (e.key === "Backspace" && !draft && tags.length) {
      // First press marks the last chip, the second takes it out
      e.preventDefault();
      if (armed) {
        remove(tags[tags.length - 1]);
        armed = false;
      } else armed = true;
      return;
    }
    if (e.key === "ArrowLeft" && e.currentTarget.selectionStart === 0 && tags.length) {
      e.preventDefault();
      chips().at(-1)?.focus();
      return;
    }
    if (e.key === "Escape" && draft) {
      e.preventDefault();
      draft = "";
      problem = "";
    }
    armed = false;
  };

  const onChipKey = (e: KeyboardEvent, i: number) => {
    const list = chips();
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      list[Math.max(0, i - 1)]?.focus();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (i + 1 < list.length) list[i + 1].focus();
      else ref?.focus();
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      const next = list[i + 1] ?? null;
      remove(tags[i], false);
      // Focus moves on to the next chip, or back to the field
      window.setTimeout(() => (next && next.isConnected ? next.focus() : ref?.focus()));
    }
  };

  const onPaste = (e: ClipboardEvent) => {
    const text = e.clipboardData?.getData("text") ?? "";
    if (!split.test(text.trim())) return;
    e.preventDefault();
    commit(draft + (draft ? (splitOnSpace ? " " : ",") : "") + text);
  };
</script>

{#snippet content(v: string | Snippet)}{#if typeof v === "string"}{v}{:else}{@render v()}{/if}{/snippet}

<div class={["ui-tagc", className]} data-invalid={invalid || undefined} data-disabled={disabled || undefined}>
  {#if label != null}
    <div class="ui-tagc__head">
      <label class="ui-tagc__label" id={labelId} for={inputId}>{@render content(label)}</label>
      {#if optional}<span class="ui-tagc__optional">Optional</span>{/if}
    </div>
  {/if}
  <!-- A click on the box's empty space puts the caret in the field -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    bind:this={box}
    class="ui-tagc__box"
    onpointerdown={(e) => {
      if (e.target === e.currentTarget) {
        e.preventDefault();
        ref?.focus();
      }
    }}
  >
    {#each tags as t, i (t)}
      <!-- Chips take focus from ← and → only, so Tab moves straight on -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <span
        class="ui-tagc__chip"
        tabindex="-1"
        title={t}
        data-armed={(armed && i === tags.length - 1) || undefined}
        data-flash={flash?.tag === t ? flash.n : undefined}
        onkeydown={(e) => onChipKey(e, i)}
        onanimationend={(e) => e.animationName === "ui-tagc-flash" && (flash = null)}
      >
        {#if avatar}
          <span class="ui-tagc__avatar" aria-hidden="true">{(Array.from(t)[0] ?? "").toUpperCase()}</span>
        {/if}
        <span class="ui-tagc__text">{t}</span>
        {#if !disabled}
          <button
            type="button"
            class="ui-tagc__remove"
            tabindex="-1"
            aria-label={`Remove ${t}`}
            onpointerdown={(e) => e.preventDefault()}
            onclick={() => remove(t)}
          >
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <path d="M3 3l6 6M9 3l-6 6" />
            </svg>
          </button>
        {/if}
      </span>
    {/each}
    <input
      bind:this={ref}
      id={inputId}
      class="ui-tagc__input"
      value={draft}
      defaultValue={draft}
      placeholder={full ? "" : tags.length ? "Add more…" : placeholder}
      disabled={disabled || full}
      dir="auto"
      autocomplete="off"
      spellcheck={false}
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      aria-describedby={[message ? messageId : null, liveId].filter(Boolean).join(" ")}
      oninput={(e) => {
        const el = e.currentTarget;
        const v = el.value;
        armed = false;
        if (problem) problem = "";
        // A separator typed anywhere – also by phone keyboards that don't report the key – turns what's before it into chips
        const parts = v.split(split);
        if (parts.length > 1) commit(parts.slice(0, -1).join(","), parts[parts.length - 1]);
        else draft = v;
        // The field always shows the draft, also when it didn't change
        if (el.value !== draft) el.value = draft;
      }}
      onkeydown={onKeyDown}
      onpaste={onPaste}
      onblur={() => {
        armed = false;
        if (draft.trim()) commit(draft);
      }}
    />
  </div>
  {#if name}
    {#each tags as t (t)}<input type="hidden" {name} value={t} />{/each}
  {/if}
  {#if message || max != null}
    <div class="ui-tagc__foot">
      {#if message}
        {#key shownError ? "error" : "hint"}
          <p class="ui-tagc__message" id={messageId} aria-live={shownError ? "polite" : undefined}>
            {@render content(message)}
          </p>
        {/key}
      {/if}
      {#if max != null}
        <!-- Three text nodes, so the digits and the slash are shaped as separate runs -->
        <span class="ui-tagc__count" data-full={full || undefined}>{#each [tags.length, "/", max] as part, i (i)}{part}{/each}</span>
      {/if}
    </div>
  {/if}
  <span class="ui-tagc__sr" id={liveId} role="status">{said}</span>
</div>

<style>:global {
/* Colors and motion as variables – override them on .ui-tagc (see Theming in the docs) */
.ui-tagc {
  --ui-tagc-title: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-tagc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-tagc-muted: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-tagc-subtle: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-tagc-faint: var(--sb-placeholder, rgba(2, 2, 2, 0.3));
  --ui-tagc-surface: var(--sb-surface, #fefefe);
  --ui-tagc-chip: rgba(0, 0, 0, 0.045);
  --ui-tagc-chip-edge: rgba(0, 0, 0, 0.06);
  --ui-tagc-chip-armed: rgba(0, 0, 0, 0.1);
  --ui-tagc-avatar: rgba(0, 0, 0, 0.08);
  --ui-tagc-flash: rgba(0, 96, 226, 0.14);
  --ui-tagc-shadow: 0 0 0 0.5px var(--sb-border, rgba(2, 2, 2, 0.08)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-tagc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(1, 1, 1, 0.13)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-tagc-shadow-focus: 0 0 0 1px var(--sb-border-strong, rgba(0, 0, 0, 0.28)), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
  --ui-tagc-danger: var(--sb-danger, #c5300b);
  --ui-tagc-danger-edge: color-mix(in srgb, var(--sb-red, #ef4636) 55%, transparent);
  --ui-tagc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-tagc-ease: cubic-bezier(0.22, 1, 0.36, 1);

  --fs: 13px;

  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-tagc-ink);
  -webkit-font-smoothing: antialiased;
}
@media (pointer: coarse) {
  .ui-tagc { --fs: 16px; }
}

.ui-tagc__head { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.ui-tagc__label { min-width: 0; font-weight: 500; color: var(--ui-tagc-title); overflow-wrap: anywhere; cursor: default; }
.ui-tagc__optional { flex: none; font-size: 12px; line-height: 16px; color: var(--ui-tagc-subtle); }

/* The box: the Text Field's look; chips wrap onto new lines and it grows with them */
.ui-tagc__box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  min-height: 32px;
  min-width: 0;
  max-height: 156px;
  padding: 3px 4px;
  border-radius: var(--sb-radius, 7px);
  background: var(--ui-tagc-surface);
  box-shadow: var(--ui-tagc-shadow);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  cursor: text;
  transition: box-shadow 140ms ease;
}
.ui-tagc__box:hover { box-shadow: var(--ui-tagc-shadow-hover); }
.ui-tagc__box:focus-within { box-shadow: var(--ui-tagc-shadow-focus); }
.ui-tagc[data-invalid] .ui-tagc__box { box-shadow: 0 0 0 1px var(--ui-tagc-danger-edge), 0 1px 2px 0 rgba(0, 0, 0, 0.05); }
.ui-tagc[data-disabled] { opacity: 0.55; }
.ui-tagc[data-disabled] .ui-tagc__box { cursor: not-allowed; }

/* A chip: a soft gray pill with the text and a small × */
.ui-tagc__chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  height: 24px;
  box-sizing: border-box;
  padding: 0 3px 0 8px;
  border-radius: 5px;
  background: var(--ui-tagc-chip);
  box-shadow: inset 0 0 0 0.5px var(--ui-tagc-chip-edge);
  font-size: 12.5px;
  color: var(--ui-tagc-ink);
  outline: none;
  animation: ui-tagc-in 220ms var(--ui-tagc-ease) both;
  transition: background-color 140ms ease;
}
.ui-tagc__chip:has(.ui-tagc__avatar) { padding-left: 3px; }
.ui-tagc__chip:focus-visible { outline: 2px solid var(--ui-tagc-focus); outline-offset: 2px; }
.ui-tagc__chip[data-armed] { background: var(--ui-tagc-chip-armed); }
.ui-tagc__chip[data-flash] { animation: ui-tagc-flash 700ms ease; }
.ui-tagc__avatar { display: grid; flex: none; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: var(--ui-tagc-avatar); font-size: 10px; font-weight: 500; color: var(--ui-tagc-muted); }
.ui-tagc__text { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-tagc__remove {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 18px;
  height: 18px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--ui-tagc-subtle);
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}
.ui-tagc__remove::before { content: ""; position: absolute; inset: -4px; }
.ui-tagc__remove:hover { background: var(--ui-tagc-chip-armed); color: var(--ui-tagc-ink); }
.ui-tagc__remove svg { display: block; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; }

.ui-tagc__input {
  flex: 1 0 80px;
  min-width: 80px;
  height: 24px;
  margin: 0;
  padding: 0 6px;
  border: 0;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: var(--fs);
  color: var(--ui-tagc-ink);
}
.ui-tagc__input::placeholder { color: var(--ui-tagc-faint); opacity: 1; }
.ui-tagc__input:disabled { cursor: not-allowed; }

.ui-tagc__foot { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.ui-tagc__message { flex: 1; min-width: 0; margin: 0; font-size: 12px; line-height: 16px; color: var(--ui-tagc-subtle); overflow-wrap: anywhere; animation: ui-tagc-message 260ms var(--ui-tagc-ease); }
.ui-tagc[data-invalid] .ui-tagc__message { color: var(--ui-tagc-danger); }
.ui-tagc__count { flex: none; margin-left: auto; font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; color: var(--ui-tagc-faint); }
.ui-tagc__count[data-full] { color: var(--ui-tagc-muted); }
.ui-tagc__sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

/* Touch screens: taller chips and a 48px target around each ×. The gaps and the box's padding leave room for it: 8px
   past the chip's end meets the next chip, 8px above and below stays clear of the next row and inside the box, which
   clips what scrolls */
@media (pointer: coarse) {
  .ui-tagc__box { min-height: 48px; padding: 8px; row-gap: 16px; column-gap: 8px; }
  .ui-tagc__chip { height: 32px; padding-right: 4px; font-size: 14px; }
  .ui-tagc__remove { width: 24px; height: 24px; }
  .ui-tagc__remove::before { inset: -12px; }
  .ui-tagc__input { height: 32px; }
}

@keyframes ui-tagc-in {
  from { opacity: 0; transform: scale(0.85); filter: blur(2px); }
}
@keyframes ui-tagc-flash {
  20%, 60% { background: var(--ui-tagc-flash); }
}
@keyframes ui-tagc-message {
  from { opacity: 0; transform: translateY(-3px); filter: blur(2px); }
}

@media (prefers-reduced-motion: reduce) {
  .ui-tagc * { animation-duration: 1ms !important; transition-duration: 1ms !important; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-tagc {
  --ui-tagc-title: var(--sb-main, rgba(255, 255, 255, 0.92));
  --ui-tagc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-tagc-muted: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-tagc-subtle: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-tagc-faint: var(--sb-placeholder, rgba(254, 254, 254, 0.3));
  --ui-tagc-surface: var(--sb-surface, #1e1e20);
  --ui-tagc-chip: rgba(255, 255, 255, 0.07);
  --ui-tagc-chip-edge: rgba(255, 255, 255, 0.08);
  --ui-tagc-chip-armed: rgba(255, 255, 255, 0.14);
  --ui-tagc-avatar: rgba(255, 255, 255, 0.12);
  --ui-tagc-flash: rgba(77, 141, 255, 0.28);
  --ui-tagc-shadow: 0 0 0 0.5px var(--sb-border, rgba(254, 254, 254, 0.14)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tagc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(253, 253, 253, 0.2)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tagc-shadow-focus: 0 0 0 1px var(--sb-border-strong, rgba(255, 255, 255, 0.3)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-tagc-danger: var(--sb-danger, #fd8b78);
  --ui-tagc-danger-edge: color-mix(in srgb, var(--sb-red, #fe6a60) 50%, transparent);
  --ui-tagc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
}</style>
