<!--
  Message Actions (Clean) – the small bar under an AI chat message, in a self-contained Svelte 5 component.
  Clean style: ghost icon buttons with thin or solid 16px glyphs, a pressed action takes the selected-tab look,
  the feedback reasons are tab buttons and Send is the dark chip. Made to sit as the last row of a white card.
    · Copy: the icon turns into a green check and the tooltip says "Copied"
    · Regenerate: the arrow spins once; with more than one version a "‹ 2 / 3 ›" switcher unfolds next to it
    · Thumbs up / down fill with a little pop; thumbs down unfolds a short feedback row with reasons and a send button
    · Read aloud: the speaker becomes a tiny equalizer while it plays, a second press stops it
  The bar stays quiet (faded) until the message is hovered or something inside it is focused.
  MessageText (also exported) crossfades the message itself when the version changes.
  The styles live in the style block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";

  export type MessageActionKey = "copy" | "regenerate" | "feedback" | "speak";
  export type FeedbackKind = "up" | "down";

  export type MessageActionsProps = {
    /** The message text – copied to the clipboard by Copy and used to time Read aloud */
    text?: string;
    /** Which actions to show, in this order */
    actions?: MessageActionKey[];
    /** All versions of the message, or just how many there are. From 2 on the version switcher shows */
    versions?: number | string[];
    /** Controlled version (0-based index) – use bind:version for two-way binding */
    version?: number;
    /** Starting version when uncontrolled – defaults to the newest */
    defaultVersion?: number;
    /** Called with the version index picked in the switcher */
    onVersionChange?: (index: number) => void;
    /** Called after Copy, with `text` */
    onCopy?: (text?: string) => void;
    /** Called when Regenerate is pressed – add a version and the switcher jumps to it */
    onRegenerate?: () => void;
    /** Keeps the regenerate arrow spinning while a new version is written */
    regenerating?: boolean;
    /** "up" or "down" when a thumb is pressed, null when it is taken back, and "down" with a reason when the feedback row is sent */
    onFeedback?: (kind: FeedbackKind | null, reason?: string) => void;
    /** Quick reasons in the feedback row. "Other" opens a small text field */
    reasons?: string[];
    /** Called with true when Read aloud starts and false when it stops */
    onSpeak?: (playing: boolean) => void;
    /** Controlled playing state, e.g. tied to your speech player */
    speaking?: boolean;
    /** How long an uncontrolled read aloud plays, in ms – defaults to an estimate from `text` */
    speakDuration?: number;
    /** Faded until the message is hovered (default true). Put data-ui-message on the message wrapper */
    quiet?: boolean;
    /** Accessible name of the bar */
    label?: string;
    class?: string;
  };

  /* ---------- Helpers ---------- */

  const reduced = () =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const icons = {
    copy: "M5.5 2A1.5 1.5 0 0 0 4 3.5V4h5A3 3 0 0 1 12 7v5h.5a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 12.5 2h-7ZM3.5 5A1.5 1.5 0 0 0 2 6.5v6A1.5 1.5 0 0 0 3.5 14H9a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 9 5H3.5Z",
    check: "M1.5 8a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0Zm8.9-1.2a.5.5 0 0 0-.8-.6L7.44 9.23 6.35 8.15a.5.5 0 1 0-.7.7l1.5 1.5a.5.5 0 0 0 .76-.06l2.5-3.5Z",
    tick: "M3.5 8.5 6.5 11.5 12.5 4.5",
    redo: "M13 8a5 5 0 1 1-1.46-3.54M13 2.5v2.5h-2.5",
    thumb: "M4.5 7v6.5H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1.5Zm1 6.5h5.95a1.5 1.5 0 0 0 1.47-1.2l.86-4.3A1.5 1.5 0 0 0 12.31 6.2H9.5l.42-2.08A1.4 1.4 0 0 0 7.3 3.1L5.5 6.8v6.7Z",
    next: "M10.85 7.65a.5.5 0 0 1 0 .7L7.2 12a.5.5 0 0 1-.7-.7L9.79 8 6.5 4.7a.5.5 0 1 1 .7-.7l3.65 3.65Z",
    close: "m4.5 4.5 7 7m0-7-7 7",
  };

  const DEFAULT_ACTIONS: MessageActionKey[] = ["copy", "regenerate", "feedback", "speak"];
  /** Known actions only, each once – an unknown key or a repeat would render a stray or doubled button */
  const cleanActions = (list: unknown): MessageActionKey[] =>
    Array.isArray(list)
      ? [...new Set(list)].filter((k): k is MessageActionKey => DEFAULT_ACTIONS.includes(k))
      : DEFAULT_ACTIONS;
  /** A whole, finite number or the fallback */
  const whole = (n: unknown, fallback: number) =>
    typeof n === "number" && Number.isFinite(n) ? Math.floor(n) : fallback;
  const fmt = (n: number) => n.toLocaleString("en-US");
  const DEFAULT_REASONS = ["Not accurate", "Too long", "Didn't follow instructions", "Other"];

  /** One button with its tooltip */
  type Item = {
    key: string;
    tip: string;
    labelText: string;
    onClick: () => void;
    content: Snippet;
    pressed?: boolean;
    flash?: boolean;
    extra?: Record<string, string | undefined>;
    expanded?: boolean;
    controls?: string;
    attach?: Attachment<HTMLButtonElement>;
  };
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import Swap from "./swap.svelte";
  import { Toggle } from "@ui-sdk/svelte/toggle";

  /** UI SDK's props for a part without its data-* attributes, which Stylebase doesn't use */
  const bare = <T extends object>(props: T): T => {
    const out: Record<PropertyKey, unknown> = {};
    for (const key of Reflect.ownKeys(props))
      if (typeof key !== "string" || !key.startsWith("data-")) out[key] = (props as Record<PropertyKey, unknown>)[key];
    return out as T;
  };

  let {
    text,
    actions: actionsProp = DEFAULT_ACTIONS,
    versions,
    version = $bindable(),
    defaultVersion,
    onVersionChange,
    onCopy,
    onRegenerate,
    regenerating = false,
    onFeedback,
    reasons = DEFAULT_REASONS,
    onSpeak,
    speaking,
    speakDuration,
    quiet = true,
    label = "Message actions",
    class: className,
  }: MessageActionsProps = $props();

  const uid = $props.id();
  const actions = $derived(cleanActions(actionsProp));
  const count = $derived(
    Math.max(1, whole(typeof versions === "number" ? versions : Array.isArray(versions) ? versions.length : 1, 1))
  );

  /* ----- Versions ----- */
  let inner = $state(untrack(() => Math.min(count - 1, Math.max(0, whole(defaultVersion, count - 1)))));
  let seenCount = untrack(() => count);
  let vote = $state<FeedbackKind | null>(null);
  let panel = $state(false);
  let reason = $state<string | null>(null);
  let other = $state("");
  let sent = $state(false);
  // A new version arrived: show it, and its vote starts fresh – before the DOM updates, like React's render-time reset
  $effect.pre(() => {
    const c = count;
    untrack(() => {
      if (c === seenCount) return;
      if (c > seenCount) {
        inner = c - 1;
        vote = null;
        panel = false;
      }
      seenCount = c;
    });
  });
  const index = $derived(Math.min(count - 1, Math.max(0, whole(version, inner))));
  const goTo = (i: number) => {
    const next = Math.min(count - 1, Math.max(0, i));
    if (next === index) return;
    if (version === undefined) inner = next;
    else version = next;
    onVersionChange?.(next);
    announce(`Version ${fmt(next + 1)} of ${fmt(count)}`);
  };

  /* ----- Status line for screen readers ----- */
  let status = $state("");
  const announce = (s: string) => (status = status === s ? `${s}\u00a0` : s);

  /* ----- Copy ----- */
  let copied = $state(0);
  $effect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => (copied = 0), 1600);
    return () => window.clearTimeout(t);
  });
  const copy = () => {
    try {
      if (text !== undefined) navigator.clipboard?.writeText(text).catch(() => {});
    } catch {
      // No clipboard here (insecure page, old browser) – the check still confirms the press
    }
    onCopy?.(text);
    copied = Date.now();
    announce("Copied");
  };

  /* ----- Regenerate ----- */
  let spin = $state(0);
  const regenerate = () => {
    spin += 1;
    onRegenerate?.();
    announce("Regenerating");
  };

  /* ----- Feedback ----- */
  const thumbsUp = () => {
    if (vote === "up") {
      vote = null;
      onFeedback?.(null);
      return;
    }
    vote = "up";
    panel = false;
    onFeedback?.("up");
    announce("Marked as good response");
  };
  const thumbsDown = () => {
    if (vote === "down") {
      vote = null;
      panel = false;
      onFeedback?.(null);
      return;
    }
    vote = "down";
    panel = true;
    sent = false;
    reason = null;
    other = "";
    onFeedback?.("down");
    announce("Marked as bad response. Tell us what went wrong below");
  };
  const send = () => {
    if (!reason || sent) return;
    onFeedback?.("down", reason === "Other" ? other.trim() || "Other" : reason);
    sent = true;
    announce("Thanks for the feedback");
  };
  $effect(() => {
    if (!sent) return;
    const t = window.setTimeout(() => (panel = false), reduced() ? 1200 : 1500);
    return () => window.clearTimeout(t);
  });
  let downRef: HTMLButtonElement | null = null;
  const setDown: Attachment<HTMLButtonElement> = (el) => {
    downRef = el;
    return () => {
      if (downRef === el) downRef = null;
    };
  };
  const closePanel = () => {
    panel = false;
    downRef?.focus();
  };

  /* ----- Read aloud ----- */
  let innerSpeaking = $state(false);
  const playing = $derived(speaking ?? innerSpeaking);
  const duration = $derived.by(() => {
    const words = text ? text.trim().split(/\s+/).length : 0;
    return typeof speakDuration === "number" && speakDuration > 0 ? speakDuration : Math.max(2600, words * 380);
  });
  // onSpeak is read when the timer ends – a new function from the parent must not restart it
  $effect(() => {
    if (speaking !== undefined || !innerSpeaking) return;
    const t = window.setTimeout(() => {
      innerSpeaking = false;
      onSpeak?.(false);
      announce("Finished reading");
    }, duration);
    return () => window.clearTimeout(t);
  });
  const speak = () => {
    const next = !playing;
    if (speaking === undefined) innerSpeaking = next;
    onSpeak?.(next);
    announce(next ? "Reading aloud" : "Stopped reading");
  };

  const active = $derived(Boolean(copied) || panel || playing || regenerating);

  const onPanelKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      closePanel();
    }
  };

  /** A button that goes away or turns off with the focus on it hands the focus to `to` (given its old parent), not the page */
  function keepFocus(e: { target: EventTarget | null; relatedTarget: EventTarget | null }, to: (parent: HTMLElement | null) => HTMLElement | null | undefined) {
    const from = e.target as HTMLButtonElement;
    const parent = from.parentElement;
    if (e.relatedTarget) return;
    queueMicrotask(() => {
      const at = document.activeElement;
      if ((at && at !== document.body) || (from.isConnected && !from.disabled && !from.closest("[inert]"))) return;
      to(parent)?.focus({ preventScroll: true });
    });
  }

  /** Where the focus goes when the button it was on turns off or folds away */
  const fallback = (parent: HTMLElement | null) =>
    parent?.closest(".ui-mac")?.querySelector<HTMLElement>(parent.closest(".ui-mac__versions") ? ".ui-mac__step:not(:disabled)" : ".ui-mac__btn--down");
</script>

<!-- ---------- Icons ---------- -->
{#snippet glyph(d: string, solid?: boolean)}<svg
    viewBox="0 0 16 16"
    class="ui-mac__glyph"
    data-solid={solid || undefined}
    aria-hidden="true"><path {d} /></svg
  >{/snippet}
<!-- The speaker: a solid body with two thin sound waves -->
{#snippet speaker()}<svg viewBox="0 0 16 16" class="ui-mac__glyph" aria-hidden="true"
    ><path
      class="ui-mac__fill"
      d="M7.4 3.2a.6.6 0 0 1 1 .46v8.68a.6.6 0 0 1-1 .46L4.6 10.5H3A1.5 1.5 0 0 1 1.5 9V7A1.5 1.5 0 0 1 3 5.5h1.6l2.8-2.3Z"
    /><path d="M10.6 6.2a2.6 2.6 0 0 1 0 3.6M12.4 4.4a5.2 5.2 0 0 1 0 7.2" /></svg
  >{/snippet}

{#snippet copyIcon()}<span class="ui-mac__icon ui-mac__morph"
    ><span class="ui-mac__layer" data-on={copied ? undefined : ""}>{@render glyph(icons.copy, true)}</span><span
      class="ui-mac__layer ui-mac__layer--check"
      data-on={copied ? "" : undefined}>{@render glyph(icons.check, true)}</span
    ></span
  >{/snippet}
{#snippet regenIcon()}<span class="ui-mac__icon"
    >{#key spin}<span class="ui-mac__spin" data-spin={spin ? "" : undefined}>{@render glyph(icons.redo)}</span
      >{/key}</span
  >{/snippet}
{#snippet thumbIcon()}<span class="ui-mac__icon ui-mac__thumb">{@render glyph(icons.thumb, true)}</span>{/snippet}
{#snippet speakIcon()}<span class="ui-mac__icon ui-mac__morph"
    ><span class="ui-mac__layer" data-on={playing ? undefined : ""}>{@render speaker()}</span><span
      class="ui-mac__layer ui-mac__eq"
      data-on={playing ? "" : undefined}><i></i><i></i><i></i><i></i></span
    ></span
  >{/snippet}

<!-- One button with its tooltip -->
{#snippet item(o: Item)}<span class="ui-mac__item" data-flash={o.flash ? "" : undefined}
    >{#if o.pressed === undefined}<button
        type="button"
        class={`ui-mac__btn ui-mac__btn--${o.key}`}
        aria-label={o.labelText}
        aria-expanded={o.expanded}
        aria-controls={o.controls}
        onclick={o.onClick}
        {...o.extra}
        {@attach o.attach}>{@render o.content()}</button
      >{:else}<!-- UI SDK's toggle keeps it pressed; the action decides what pressing it means --><Toggle
        bind:pressed={() => o.pressed, () => {}}
        onPressedChange={o.onClick}
        >{#snippet render({ props: part })}<button
            {...bare(part)}
            type="button"
            class={`ui-mac__btn ui-mac__btn--${o.key}`}
            aria-label={o.labelText}
            aria-expanded={o.expanded}
            aria-controls={o.controls}
            {...o.extra}
            {@attach o.attach}>{@render o.content()}</button
          >{/snippet}</Toggle
      >{/if}<span class="ui-mac__tip" aria-hidden="true"><Swap id={o.tip}>{o.tip}</Swap></span></span
  >{/snippet}

<!-- A step arrow that turns off hands the focus to the other one; the feedback row folding away hands it to the thumbs down -->
<div
  class={["ui-mac", className]}
  data-quiet={quiet ? "" : undefined}
  data-active={active ? "" : undefined}
  onfocusout={(e) => keepFocus(e, fallback)}
  ><div class="ui-mac__bar" role="group" aria-label={label}
    >{#each actions as key (key)}{#if key === "copy"}{@render item({
          key: "copy",
          tip: copied ? "Copied" : "Copy",
          labelText: copied ? "Copied" : "Copy message",
          onClick: copy,
          flash: Boolean(copied),
          extra: { "data-done": copied ? "" : undefined },
          content: copyIcon,
        })}{:else if key === "regenerate"}<span class="ui-mac__regen"
          >{@render item({
            key: "regenerate",
            tip: regenerating ? "Writing…" : "Regenerate",
            labelText: "Regenerate response",
            onClick: regenerate,
            extra: { "data-busy": regenerating ? "" : undefined },
            content: regenIcon,
          })}<span class="ui-mac__versions" data-open={count > 1 ? "" : undefined} inert={count < 2}
            ><span class="ui-mac__versions-clip" role="group" aria-label="Versions"
              ><button
                type="button"
                class="ui-mac__step"
                data-dir="prev"
                aria-label="Previous version"
                disabled={index === 0}
                onclick={() => goTo(index - 1)}>{@render glyph(icons.next, true)}</button
              ><span class="ui-mac__count" aria-label={`Version ${fmt(index + 1)} of ${fmt(count)}`}
                ><Swap id={String(index)} class="ui-mac__count-now">{fmt(index + 1)}</Swap><span aria-hidden="true"
                  >/</span
                ><Swap id={String(count)}>{fmt(count)}</Swap></span
              ><button
                type="button"
                class="ui-mac__step"
                data-dir="next"
                aria-label="Next version"
                disabled={index >= count - 1}
                onclick={() => goTo(index + 1)}>{@render glyph(icons.next, true)}</button
              ></span
            ></span
          ></span
        >{:else if key === "feedback"}{@render item({
          key: "up",
          tip: vote === "up" ? "Thanks!" : "Good response",
          labelText: "Good response",
          pressed: vote === "up",
          onClick: thumbsUp,
          content: thumbIcon,
        })}{@render item({
          key: "down",
          tip: "Bad response",
          labelText: "Bad response",
          pressed: vote === "down",
          expanded: panel,
          controls: `${uid}-feedback`,
          onClick: thumbsDown,
          attach: setDown,
          content: thumbIcon,
        })}{:else}{@render item({
          key: "speak",
          tip: playing ? "Stop" : "Read aloud",
          labelText: playing ? "Stop reading" : "Read aloud",
          pressed: playing,
          onClick: speak,
          content: speakIcon,
        })}{/if}{/each}</div
  >{#if actions.includes("feedback")}<div
      id={`${uid}-feedback`}
      class="ui-mac__fold"
      data-open={panel ? "" : undefined}
      inert={!panel}
      ><div class="ui-mac__clip"
        ><!-- svelte-ignore a11y_no_noninteractive_element_interactions --><div
          class="ui-mac__panel"
          role="group"
          aria-labelledby={`${uid}-ask`}
          onkeydown={onPanelKey}
          ><div class="ui-mac__panel-head"
            ><span id={`${uid}-ask`} class="ui-mac__ask">What went wrong?</span><button
              type="button"
              class="ui-mac__close"
              aria-label="Close feedback"
              onclick={closePanel}>{@render glyph(icons.close)}</button
            ></div
          ><div class="ui-mac__chips"
            >{#each Array.isArray(reasons) ? reasons : [] as r, i (`${r}-${i}`)}<Toggle
                bind:pressed={() => reason === r, () => {}}
                onPressedChange={(on: boolean) => (reason = on ? r : null)}
                disabled={sent}
                >{#snippet render({ props: part })}<button {...bare(part)} type="button" class="ui-mac__chip" title={r} dir="auto"
                    >{r}</button
                  >{/snippet}</Toggle
              >{/each}<button
              type="button"
              class="ui-mac__send"
              data-sent={sent ? "" : undefined}
              disabled={!reason}
              aria-disabled={sent || undefined}
              onclick={send}
              ><Swap id={sent ? "sent" : "send"}
                >{#if sent}{@render glyph(icons.tick)}Thanks!{:else}Send{/if}</Swap
              ></button
            ></div
          >{#if Array.isArray(reasons) && reasons.includes("Other")}<div
              class="ui-mac__fold"
              data-open={reason === "Other" && !sent ? "" : undefined}
              inert={reason !== "Other" || sent}
              ><div class="ui-mac__clip"
                ><input
                  class="ui-mac__input"
                  bind:value={other}
                  defaultValue={other}
                  placeholder="Tell us more (optional)"
                  dir="auto"
                  aria-label="What went wrong, in your words"
                  onkeydown={(e) => {
                    if (e.key === "Enter") send();
                  }}
                /></div
              ></div
            >{/if}</div
        ></div
      ></div
    >{/if}<span class="ui-mac__sr" aria-live="polite">{status}</span></div
>

<style>:global {
/* Colors and motion as variables – override them on .ui-mac */
.ui-mac {
  --ui-mac-card: var(--sb-surface, #fefefe);
  --ui-mac-strong: var(--sb-main, #000000);
  --ui-mac-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-mac-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-mac-muted: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-mac-faint: rgba(0, 0, 0, 0.27);
  --ui-mac-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-mac-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-mac-fill: rgba(0, 0, 0, 0.06);
  --ui-mac-wash: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-mac-solid: var(--sb-primary, rgba(1, 1, 1, 0.88));
  --ui-mac-solid-hover: rgba(0, 0, 0, 0.8);
  --ui-mac-on-solid: var(--sb-on-primary, #fcfcfc);
  --ui-mac-accent: rgba(0, 96, 226, 0.765);
  --ui-mac-ok: var(--sb-success, #1f8c50);
  --ui-mac-ok-bg: color-mix(in srgb, var(--sb-green, #61ca89) 8%, transparent);
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  --ui-mac-shadow: var(--sb-shadow-card, 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05));
  --ui-mac-shadow-pop: var(--sb-shadow-popover, 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 12px 28px -10px rgba(0, 0, 0, 0.16), 0 1px 2px 0 rgba(0, 0, 0, 0.05));
  --ui-mac-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-mac-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  box-sizing: border-box;
  display: block;
  width: 100%;
  min-width: 0;
  container-type: inline-size;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
  color: var(--ui-mac-ink);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
.ui-mac *, .ui-mac *::before, .ui-mac *::after { box-sizing: border-box; }
:where(.ui-mac) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.ui-mac button:focus-visible { outline: 2px solid var(--ui-mac-focus); outline-offset: 2px; }
/* Typing in a field: no ring – the caret shows where you are, the edge only firms up a little */
.ui-mac .ui-mac__input:is(:focus, :focus-visible) { outline: none; box-shadow: var(--ui-mac-shadow), inset 0 0 0 0.5px var(--sb-border-strong, var(--ui-mac-faint)); }
.ui-mac svg { display: block; flex: none; }
.ui-mac__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* ----- The bar: quiet until the message is hovered, something inside is focused or busy ----- */
/* Wraps to a second row in a very narrow message instead of running out of it */
.ui-mac__bar { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; min-height: 28px; transition: opacity 240ms ease; }
.ui-mac[data-quiet] .ui-mac__bar { opacity: 0.6; }
.ui-mac[data-quiet]:hover .ui-mac__bar,
.ui-mac[data-quiet]:focus-within .ui-mac__bar,
.ui-mac[data-quiet][data-active] .ui-mac__bar,
:where([data-ui-message]:hover, [data-ui-message]:focus-within) .ui-mac[data-quiet] .ui-mac__bar { opacity: 1; }

/* Ghost icon buttons; pressed takes the selected-tab look */
.ui-mac__item { position: relative; display: inline-flex; flex: none; }
.ui-mac__btn { display: grid; place-items: center; width: 28px; height: 28px; border-radius: calc(var(--sb-radius-sm, 5px) + 1px); color: var(--ui-mac-icon); transition: background-color 160ms ease, color 160ms ease, box-shadow 160ms ease; }
.ui-mac__btn:hover { background: var(--ui-mac-wash); color: var(--ui-mac-ink); }
.ui-mac__btn:active .ui-mac__icon { transform: scale(0.9); }
.ui-mac__btn[aria-pressed="true"],
.ui-mac__btn[aria-pressed="true"]:hover { background: var(--ui-mac-fill); box-shadow: inset 0 0 0 0.5px var(--ui-mac-line); color: var(--ui-mac-ink); }
.ui-mac__btn--copy[data-done] { color: var(--ui-mac-ok); }

.ui-mac__icon { position: relative; display: grid; place-items: center; width: 16px; height: 16px; transition: transform 160ms var(--ui-mac-ease); }
.ui-mac__glyph { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }
.ui-mac__glyph[data-solid] { fill: currentColor; stroke: none; }
.ui-mac__fill { fill: currentColor; stroke: none; }

/* Two icons on top of each other – one blurs away while the other comes in */
.ui-mac__morph { display: grid; }
.ui-mac__layer { grid-area: 1 / 1; display: grid; place-items: center; opacity: 0; transform: scale(0.6); filter: blur(2px); transition: opacity 200ms ease, transform 300ms var(--ui-mac-ease), filter 200ms ease; }
.ui-mac__layer[data-on] { opacity: 1; transform: none; filter: none; }

/* Regenerate spins once per press, and keeps going while busy */
.ui-mac__spin { display: grid; place-items: center; }
.ui-mac__spin[data-spin] { animation: ui-mac-spin 640ms var(--ui-mac-ease); }
.ui-mac__btn[data-busy] { color: var(--ui-mac-ink); }
.ui-mac__btn[data-busy] .ui-mac__spin { animation: ui-mac-spin 900ms linear infinite; }

/* Thumbs: down is the same glyph turned upside down; a vote gives it a little pop */
.ui-mac__btn--down .ui-mac__glyph { transform: scaleY(-1); }
.ui-mac__btn[aria-pressed="true"] .ui-mac__thumb { animation: ui-mac-pop 420ms var(--ui-mac-ease); }

/* Read aloud: four bars in the accent blue that bounce while it plays */
.ui-mac__eq { display: flex; align-items: center; justify-content: center; gap: 2px; width: 16px; height: 16px; color: var(--ui-mac-accent); }
.ui-mac__eq i { display: block; width: 2px; height: 11px; border-radius: 1px; background: currentColor; transform: scaleY(0.3); }
.ui-mac__eq[data-on] i { animation: ui-mac-eq 900ms ease-in-out infinite; }
.ui-mac__eq[data-on] i:nth-child(2) { animation-delay: -300ms; animation-duration: 760ms; }
.ui-mac__eq[data-on] i:nth-child(3) { animation-delay: -520ms; animation-duration: 1000ms; }
.ui-mac__eq[data-on] i:nth-child(4) { animation-delay: -140ms; animation-duration: 820ms; }

/* ----- Tooltips: a small white popover above the button – on hover after a beat, on keyboard focus, and briefly after Copy ----- */
.ui-mac__tip { position: absolute; bottom: calc(100% + 6px); left: 50%; z-index: 3; display: block; width: max-content; padding: 2px 8px; border-radius: 6px; background: var(--sb-overlay, var(--ui-mac-card)); box-shadow: var(--ui-mac-shadow-pop); font-size: 12px; font-weight: 500; line-height: 20px; color: var(--ui-mac-ink); white-space: nowrap; pointer-events: none; opacity: 0; transform: translate(-50%, 3px); transition: opacity 140ms ease, transform 200ms var(--ui-mac-ease); }
.ui-mac__btn:focus-visible + .ui-mac__tip,
.ui-mac__item[data-flash] .ui-mac__tip { opacity: 1; transform: translate(-50%, 0); transition-delay: 0ms; }
@media (hover: hover) {
  .ui-mac__item:hover .ui-mac__tip { opacity: 1; transform: translate(-50%, 0); transition-delay: 380ms; }
}

/* ----- Version switcher: unfolds next to Regenerate once there are two versions ----- */
.ui-mac__regen { display: inline-flex; align-items: center; flex: none; }
.ui-mac__versions { display: grid; grid-template-columns: 0fr; opacity: 0; transition: grid-template-columns 420ms var(--ui-mac-ease), opacity 220ms ease; }
.ui-mac__versions[data-open] { grid-template-columns: 1fr; opacity: 1; transition: grid-template-columns 420ms var(--ui-mac-ease), opacity 320ms ease 100ms; }
.ui-mac__versions-clip { display: flex; align-items: center; min-width: 0; overflow: hidden; padding-right: 2px; }
.ui-mac__step { display: grid; flex: none; place-items: center; width: 20px; height: 28px; border-radius: calc(var(--sb-radius-sm, 5px) + 1px); color: var(--ui-mac-icon); transition: background-color 160ms ease, color 160ms ease, opacity 160ms ease; }
.ui-mac__step[data-dir="prev"] .ui-mac__glyph { transform: scaleX(-1); }
.ui-mac__step:hover:not(:disabled) { background: var(--ui-mac-wash); color: var(--ui-mac-ink); }
.ui-mac__step:disabled { cursor: default; opacity: 0.45; }
.ui-mac__count { display: inline-flex; align-items: center; gap: 2px; padding: 0 2px; font-size: 12px; line-height: 16px; color: var(--sb-placeholder, var(--ui-mac-faint)); white-space: nowrap; font-variant-numeric: tabular-nums; }
.ui-mac__count-now { color: var(--ui-mac-ink); font-weight: 500; }
.ui-mac__count > .ui-mac__swap:last-child { color: var(--ui-mac-muted); }

/* ----- Swapping text ----- */
.ui-mac__swap { display: inline-grid; min-width: 0; }
.ui-mac__swap-item { grid-area: 1 / 1; display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 0; animation: ui-mac-in 300ms ease both; }
.ui-mac__swap-item[data-out] { animation: ui-mac-out 220ms ease both; }

/* ----- Feedback row: unfolds below the bar, no card of its own – it sits in the card the bar sits in ----- */
.ui-mac__fold { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 420ms var(--ui-mac-ease), opacity 220ms ease; }
.ui-mac__fold[data-open] { grid-template-rows: 1fr; opacity: 1; transition: grid-template-rows 420ms var(--ui-mac-ease), opacity 320ms ease 80ms; }
.ui-mac__clip { min-height: 0; overflow: hidden; margin: -3px; padding: 3px; }  /* the 3px keep hairlines and focus rings from being clipped */
.ui-mac__panel { padding: 10px 8px 8px; }
.ui-mac__panel-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 24px; }
.ui-mac__ask { font-size: 13px; font-weight: 500; line-height: 20px; color: var(--ui-mac-strong); }
.ui-mac__close { display: grid; flex: none; place-items: center; width: 24px; height: 24px; margin-right: -4px; border-radius: calc(var(--sb-radius-sm, 5px) + 1px); color: var(--ui-mac-icon); transition: background-color 160ms ease, color 160ms ease; }
.ui-mac__close:hover { background: var(--ui-mac-wash); color: var(--ui-mac-ink); }
.ui-mac__chips { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; }
/* Reasons: the tab-button look – a hairline, gray text; the picked one gets the gray fill */
.ui-mac__chip { max-width: 100%; overflow: hidden; text-overflow: ellipsis; height: 28px; padding: 4px 10px; border-radius: calc(var(--sb-radius-sm, 5px) + 1px); box-shadow: inset 0 0 0 0.5px var(--ui-mac-line); font-size: 13px; font-weight: 500; line-height: 20px; color: var(--ui-mac-text); white-space: nowrap; transition: background-color 140ms ease, color 140ms ease, opacity 200ms ease; }
.ui-mac__chip:hover:not(:disabled) { background: var(--ui-mac-wash); color: var(--ui-mac-ink); }
.ui-mac__chip[aria-pressed="true"], .ui-mac__chip[aria-pressed="true"]:hover:not(:disabled) { background: var(--ui-mac-fill); color: var(--ui-mac-ink); }
.ui-mac__chip:disabled { cursor: default; }
.ui-mac__chip:disabled:not([aria-pressed="true"]) { opacity: 0.45; }
/* Send: the dark chip; once sent a soft green fill */
.ui-mac__send { display: inline-flex; align-items: center; justify-content: center; min-width: 60px; height: 28px; margin-left: auto; padding: 0 10px; border-radius: calc(var(--sb-radius-sm, 5px) + 1px); background: var(--ui-mac-solid); font-size: 13px; font-weight: 500; line-height: 20px; color: var(--ui-mac-on-solid); white-space: nowrap; transition: background-color 220ms ease, color 220ms ease, opacity 200ms ease; }
.ui-mac__send:hover:not(:disabled):not([data-sent]) { background: var(--ui-mac-solid-hover); }
.ui-mac__send:disabled { cursor: default; opacity: 0.3; }
.ui-mac__send[data-sent] { cursor: default; background: var(--ui-mac-ok-bg); color: var(--ui-mac-ok); }
.ui-mac__send .ui-mac__glyph { width: 14px; height: 14px; stroke-width: 1.5; }
.ui-mac__input { display: block; width: 100%; height: 32px; margin-top: 8px; padding: 0 10px; border: 0; border-radius: calc(var(--sb-radius, 7px) - 1px); background: var(--ui-mac-card); box-shadow: var(--ui-mac-shadow); font: inherit; font-size: 13px; line-height: 20px; color: var(--ui-mac-ink); outline: none; }
.ui-mac__input::placeholder { color: var(--sb-placeholder, var(--ui-mac-faint)); }

/* ----- Message text that crossfades between versions (MessageText) ----- */
.ui-mac-text { overflow: hidden; transition: height 360ms var(--ui-mac-ease, var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1))); }
.ui-mac-text__swap { display: grid; }
.ui-mac-text__inner { min-width: 0; overflow-wrap: anywhere; }
.ui-mac-text__swap > .ui-mac__swap-item { display: block; animation: ui-mac-text-in 420ms ease both; }
.ui-mac-text__swap > .ui-mac__swap-item[data-out] { animation: ui-mac-out 260ms ease both; }

@keyframes ui-mac-in { from { opacity: 0; filter: blur(2px); } }
@keyframes ui-mac-text-in { from { opacity: 0; filter: blur(3px); } }
@keyframes ui-mac-out { from { opacity: 1; } to { opacity: 0; filter: blur(2px); } }
@keyframes ui-mac-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes ui-mac-pop { 0% { transform: scale(1); } 40% { transform: scale(1.22) rotate(-8deg); } 100% { transform: scale(1); } }
@keyframes ui-mac-eq { 0%, 100% { transform: scaleY(0.3); } 50% { transform: scaleY(1); } }

/* Narrow: the feedback row stacks its send button under the reasons */
@container (max-width: 320px) {
  .ui-mac__send { flex-basis: 100%; }
}

@media (pointer: coarse) {
  .ui-mac[data-quiet] .ui-mac__bar { opacity: 1; }
  /* 36px buttons and steps 12px apart, and chip rows 14px apart: a 48px target around each without overlap */
  .ui-mac__bar { gap: 12px; }
  .ui-mac__btn { width: 36px; height: 36px; }
  .ui-mac__step { width: 36px; height: 36px; }
  /* Regenerate and the version steps sit together; 12px keeps Regenerate's 48px target clear of the first step */
  .ui-mac__step[data-dir="prev"] { margin-inline-start: 12px; }
  .ui-mac__chips { gap: 14px; }
  .ui-mac__chip, .ui-mac__send { height: 34px; padding-top: 7px; padding-bottom: 7px; }
  .ui-mac__close { width: 32px; height: 32px; }
  .ui-mac__input { height: 38px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-mac *, .ui-mac *::before, .ui-mac *::after, .ui-mac-text, .ui-mac-text * { animation: none !important; transition: none !important; }
  .ui-mac__eq[data-on] i:nth-child(odd) { transform: scaleY(0.8); }
  .ui-mac__eq[data-on] i:nth-child(even) { transform: scaleY(0.5); }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-mac {
  --ui-mac-card: var(--sb-surface, #1e1e20);
  --ui-mac-strong: var(--sb-main, #ffffff);
  --ui-mac-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-mac-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-mac-muted: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-mac-faint: rgba(255, 255, 255, 0.3);
  --ui-mac-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-mac-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-mac-fill: rgba(255, 255, 255, 0.08);
  --ui-mac-wash: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-mac-solid: var(--sb-primary, rgba(254, 254, 254, 0.9));
  --ui-mac-solid-hover: rgba(255, 255, 255, 0.8);
  --ui-mac-on-solid: var(--sb-on-primary, #1c1c1e);
  --ui-mac-accent: var(--sb-blue, #50b2fd);
  --ui-mac-ok: var(--sb-green, #61ca89);
  --ui-mac-ok-bg: color-mix(in srgb, var(--sb-green, #7ecda0) 14%, transparent);
  --ui-mac-shadow: var(--sb-shadow-card, 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.4));
  --ui-mac-shadow-pop: var(--sb-shadow-popover, 0 0 0 0.5px rgba(255, 255, 255, 0.12), 0 12px 28px -10px rgba(0, 0, 0, 0.6));
  --ui-mac-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
}</style>
