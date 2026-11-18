<!--
  Comment Thread (Clean) – one comment with its replies, including an assistant that reports what it did, in a
  self-contained Svelte 5 component. Clean style: no tray – one white card with hairline shadows: the heading on top,
  the conversation in the middle and the reply field lying right in the card as its last row.
  Assistant replies can fold open to show the details; replying shows a shimmering thinking state
  while an async answer comes back. The styles live in the style block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  export type ThreadAuthor = { name: string; avatar?: Snippet | string; assistant?: boolean };

  export type ThreadMessage = {
    id: string;
    author: ThreadAuthor;
    createdAt: Date | number;
    text: string;
    /** Assistant replies: a short status line that folds open to show these details */
    status?: string;
    details?: string[];
  };

  export type CommentThreadProps = {
    title?: string;
    messages: ThreadMessage[];
    currentUser: ThreadAuthor;
    /** The assistant that answers – used for the thinking state */
    assistant?: ThreadAuthor;
    /**
     * Called with every new reply. Return a message (or a promise of one) to let the assistant answer;
     * return nothing to just post the reply.
     */
    onReply?: (text: string) => ThreadMessage | Promise<ThreadMessage | void> | void;
    onClose?: () => void;
    class?: string;
  };

  function ago(time: number, now: number) {
    const s = Math.max(0, Math.round((now - time) / 1000));
    if (s < 45) return "just now";
    const m = Math.round(s / 60);
    if (m < 60) return `${m}min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.round(h / 24);
    if (d < 30) return `${d}d ago`;
    return d < 365 ? `${Math.round(d / 30)}mo ago` : `${Math.round(d / 365)}y ago`;
  }

  // 1284 → "1,284"
  const count = new Intl.NumberFormat("en");
  /** Counts the messages sent from here, so two in the same millisecond still get their own id */
  let sent = 0;

  /** Two initials from whole letters – skips emoji and stray spaces, so "🦊 Fox" gives "F" */
  const initials = (name: string) =>
    name
      .split(/\s+/)
      .map((w) => Array.from(w).find((c) => /[\p{L}\p{N}]/u.test(c)))
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase();
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/svelte/collapsible";

  /** UI SDK's props for a part without its data-* attributes, which Stylebase doesn't use */
  const bare = <T extends object>(props: T): T => {
    const out: Record<PropertyKey, unknown> = {};
    for (const key of Reflect.ownKeys(props))
      if (typeof key !== "string" || !key.startsWith("data-")) out[key] = (props as Record<PropertyKey, unknown>)[key];
    return out as T;
  };

  let {
    title = "Comment",
    messages: initial,
    currentUser,
    assistant,
    onReply,
    onClose,
    class: className,
  }: CommentThreadProps = $props();

  // The starting messages are read once; later changes to the prop are ignored
  let messages = $state.raw(untrack(() => initial));
  // Assistant replies that are there from the start come in a beat after the comment above them
  const firstIds = untrack(() => new Set(initial.filter((m) => m.author.assistant).map((m) => m.id)));
  let open = $state.raw(new Set<string>());
  let draft = $state("");
  let thinking = $state(false);
  let now = $state(Date.now());
  // Avatars whose picture failed to load, by message id ("thinking" for the thinking state)
  let failed = $state<Record<string, boolean>>({});
  let list = $state<HTMLDivElement | null>(null);
  let morph = $state<HTMLDivElement | null>(null);

  // The conversation glides to the height of its content instead of jumping: the outer box follows the inner one
  // with a height transition whenever the content grows or shrinks
  $effect(() => {
    const o = morph;
    const i = list;
    if (!o || !i) return;
    const sync = () => {
      o.style.height = `${i.offsetHeight}px`;
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(i);
    // Transitions switch on after the first measurement, so the first render doesn't animate
    const frame = requestAnimationFrame(() => o.setAttribute("data-smooth", ""));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  });

  $effect(() => {
    const t = window.setInterval(() => (now = Date.now()), 30_000);
    return () => window.clearInterval(t);
  });

  // Follow the conversation as it grows
  $effect(() => {
    void messages.length;
    void thinking;
    untrack(() => list)?.scrollTo({ top: untrack(() => list)!.scrollHeight, behavior: "smooth" });
  });

  const send = async () => {
    const text = draft.trim();
    if (!text || thinking) return;
    draft = "";
    now = Date.now();
    lockHeight(true);
    messages = [...messages, { id: `m-${Date.now()}-${++sent}`, author: currentUser, createdAt: Date.now(), text }];
    const answer = onReply?.(text);
    if (!answer) return;
    // The thinking state starts with a fresh avatar
    delete failed.thinking;
    thinking = true;
    try {
      const reply = await answer;
      if (reply) messages = [...messages, { ...reply, createdAt: Date.now() }];
    } catch {
      // A failed reply leaves the thread as it is – onReply shows its own error
    } finally {
      thinking = false;
      now = Date.now();
    }
  };

  // New messages keep the card at its height and the conversation scrolls up; folding details lets it grow again
  const lockHeight = (on: boolean) => {
    if (list) list.style.maxHeight = on ? `${list.offsetHeight}px` : "";
  };

  const toggle = (id: string) => {
    lockHeight(false);
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a fresh copy that replaces the raw state
    const next = new Set(open);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    open = next;
  };
</script>

<!-- 16px icons with thin, round lines -->
{#snippet icon(d: string)}<svg viewBox="0 0 16 16" class="ui-ctc__glyph" aria-hidden="true"><path {d} /></svg>{/snippet}

<!-- A picture that fails to load falls back to the initials -->
{#snippet avatar(author: ThreadAuthor, key: string)}{#if author.avatar && typeof author.avatar !== "string"}<span
      class="ui-ctc__avatar">{@render author.avatar()}</span
    >{:else if typeof author.avatar === "string" && !failed[key]}<img
      class="ui-ctc__avatar"
      src={author.avatar}
      alt=""
      width={20}
      height={20}
      loading="lazy"
      onerror={() => (failed[key] = true)}
    />{:else}<span class="ui-ctc__avatar ui-ctc__avatar--initials" aria-hidden="true">{initials(author.name)}</span
    >{/if}{/snippet}

<!-- Written without whitespace between tags, so no stray text nodes end up in the parts – the DOM matches React's -->
<section class={["ui-ctc", className]} aria-label={title}
  ><header class="ui-ctc__head"
    ><h3 class="ui-ctc__title" {title} dir="auto">{title}</h3
    ><!-- The count, the space and the word are three text nodes, as React renders them --><span class="ui-ctc__count"
      >{#each [count.format(messages.length), " ", messages.length === 1 ? "message" : "messages"] as part, i (i)}{part}{/each}</span
    >{#if onClose}<button type="button" class="ui-ctc__icon-btn" aria-label="Close comment" onclick={onClose}
        >{@render icon("m4.5 4.5 7 7M11.5 4.5l-7 7")}</button
      >{/if}</header
  ><!-- Only the conversation glides to its new height – the reply row below always stays in view --><div
    class="ui-ctc__morph"
    bind:this={morph}
    ><div class="ui-ctc__scroll" bind:this={list} aria-live="polite"
      >{#each messages as m (m.id)}{@const isOpen = open.has(m.id)}{@const command = /^\/edit\b/i.test(
          m.text.trim()
        )}<article class="ui-ctc__msg" data-delayed={firstIds.has(m.id) || undefined}
          ><div class="ui-ctc__meta"
            >{@render avatar(m.author, m.id)}<span class="ui-ctc__name" title={m.author.name} dir="auto"
              >{m.author.name}</span
            ><time class="ui-ctc__time" datetime={new Date(m.createdAt).toISOString()}>{ago(+m.createdAt, now)}</time
            ></div
          >{#if m.text}<p class="ui-ctc__text" dir="auto"
              >{#if command}<span class="ui-ctc__command">/edit</span
                >{#each [" ", m.text.trim().replace(/^\/edit\s*/i, "")] as part, i (i)}{part}{/each}{:else}{m.text}{/if}</p
            >{/if}{#if m.status}<!-- UI SDK's collapsible folds the details --><Collapsible
                bind:open={() => isOpen, () => {}}
                onOpenChange={() => toggle(m.id)}
                disabled={!m.details?.length}
                >{#snippet render({ props: root })}<div {...bare(root)} class="ui-ctc__status"
              ><CollapsibleTrigger
                >{#snippet render({ props: part })}<!-- Without details it stays a disabled button, out of the tab order, as before --><button
                {...bare(part)}
                type="button"
                class="ui-ctc__status-btn"
                disabled={!m.details?.length}
                aria-disabled={undefined}
                ><svg viewBox="0 0 16 16" class="ui-ctc__check" aria-hidden="true"
                  ><path
                    d="M1.5 8a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0Zm8.9-1.2a.5.5 0 0 0-.8-.6L7.44 9.23 6.35 8.15a.5.5 0 1 0-.7.7l1.5 1.5a.5.5 0 0 0 .76-.06l2.5-3.5Z"
                  /></svg
                ><span class="ui-ctc__status-text" title={m.status} dir="auto">{m.status}</span
                >{#if m.details?.length}<span class="ui-ctc__chevron">{@render icon("m5 6.5 3 3 3-3")}</span
                  >{/if}</button
              >{/snippet}</CollapsibleTrigger
              >{#if m.details?.length}<CollapsiblePanel keepMounted
                  >{#snippet render({ props: part })}<div {...bare(part)} hidden={undefined} class="ui-ctc__details" data-open={isOpen || undefined} inert={!isOpen}
                  ><ul>{#each m.details as d, i (i)}<li dir="auto" style:--i={i}>{d}</li>{/each}</ul></div
                >{/snippet}</CollapsiblePanel
                >{/if}</div
            >{/snippet}</Collapsible
            >{/if}</article
        >{/each}{#if thinking && assistant}<article class="ui-ctc__msg" aria-label={`${assistant.name} is thinking`}
          ><div class="ui-ctc__meta"
            >{@render avatar(assistant, "thinking")}<span class="ui-ctc__name">{assistant.name}</span></div
          ><p class="ui-ctc__text"><span class="ui-ctc__thinking" data-text="Thinking…">Thinking…</span></p></article
        >{/if}</div
    ></div
  ><!-- The reply row lies right in the card – no own fill, no line above --><form
    class="ui-ctc__composer"
    onsubmit={(e) => {
      e.preventDefault();
      send();
    }}
    ><input
      class="ui-ctc__input"
      bind:value={draft}
      defaultValue={draft}
      placeholder={assistant ? `Reply, or ask @${assistant.name}…` : "Add comment…"}
      aria-label="Reply"
    /><button type="submit" class="ui-ctc__send" aria-label="Send reply" disabled={!draft.trim() || thinking}
      ><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 12.5v-9M4.25 7.25 8 3.5l3.75 3.75" /></svg></button
    ></form
  ></section
>

<style>:global {
/* Colors and motion as variables – override them on .ui-ctc */
.ui-ctc {
  --ui-ctc-card: var(--sb-surface, #fefefe);
  --ui-ctc-strong: var(--sb-main, #000000);
  --ui-ctc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-ctc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-ctc-muted: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-ctc-faint: var(--sb-placeholder, rgba(0, 0, 0, 0.27));
  --ui-ctc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-ctc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-ctc-tree: rgba(0, 0, 0, 0.1);
  --ui-ctc-fill: rgba(0, 0, 0, 0.06);
  --ui-ctc-wash: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-ctc-solid: var(--sb-primary, rgba(1, 1, 1, 0.88));
  --ui-ctc-on-solid: var(--sb-on-primary, #fcfcfc);
  --ui-ctc-accent: rgba(0, 96, 226, 0.765);
  --ui-ctc-ok: var(--sb-success, #1f8c50);
  --ui-ctc-shine: rgba(255, 255, 255, 0.82);
  --ui-ctc-avatar-ring: rgba(0, 0, 0, 0.08);
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  --ui-ctc-shadow: var(--sb-shadow-card, 0 0 0 0.5px var(--sb-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05));
  --ui-ctc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-ctc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  box-sizing: border-box;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 420px;
  overflow: hidden;
  border-radius: var(--sb-radius-lg, 10px);
  background: var(--ui-ctc-card);
  box-shadow: var(--ui-ctc-shadow);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--ui-ctc-ink);
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}
.ui-ctc *, .ui-ctc *::before, .ui-ctc *::after { box-sizing: border-box; }
:where(.ui-ctc) button {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
:where(.ui-ctc) svg { display: block; flex: none; }
.ui-ctc button:focus-visible { outline: 2px solid var(--ui-ctc-focus); outline-offset: 2px; }
.ui-ctc__glyph { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round; stroke-linejoin: round; }

/* ---------- Header ---------- */
.ui-ctc__head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 10px 10px 10px 16px;
  border-bottom: 0.5px solid var(--ui-ctc-line);
}
/* A long title takes two lines at most – the count and close stay in place */
.ui-ctc__title { display: -webkit-box; min-width: 0; overflow: hidden; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; margin: 0; font-size: 13px; font-weight: 500; line-height: 20px; color: var(--ui-ctc-strong); }
.ui-ctc__count { flex: none; margin-right: auto; white-space: nowrap; font-size: 12px; line-height: 16px; color: var(--ui-ctc-muted); font-variant-numeric: tabular-nums; }
/* Close: a ghost icon button */
.ui-ctc__icon-btn {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  color: var(--ui-ctc-icon);
  transition: background-color 160ms ease, color 160ms ease;
}
.ui-ctc__icon-btn:hover { background: var(--ui-ctc-wash); color: var(--ui-ctc-ink); }

/* ---------- The conversation ---------- */
.ui-ctc__scroll {
  display: grid;
  gap: 16px;
  align-content: start;
  min-height: var(--ui-ctc-min-height, 0px);
  max-height: var(--ui-ctc-max-height, 340px);
  padding: 16px 16px 12px;
  overflow-y: auto;
  scrollbar-width: none;
  /* Soft edges at the top and towards the reply row, so nothing ends in a hard cut */
  -webkit-mask-image: linear-gradient(transparent, #000 12px, #000 calc(100% - 10px), transparent);
  mask-image: linear-gradient(transparent, #000 12px, #000 calc(100% - 10px), transparent);
}
.ui-ctc__scroll::-webkit-scrollbar { display: none; }
/* Each message builds up piece by piece: name row, text, status – the assistant's first reply a beat later */
.ui-ctc__msg { --ui-ctc-d: 0ms; min-width: 0; }
.ui-ctc__msg[data-delayed] { --ui-ctc-d: 700ms; }
.ui-ctc__msg > * { animation: ui-ctc-in 420ms var(--ui-ctc-ease) both; animation-delay: var(--ui-ctc-d); }
.ui-ctc__msg > :nth-child(2) { animation-delay: calc(var(--ui-ctc-d) + 80ms); }
.ui-ctc__msg > :nth-child(3) { animation-delay: calc(var(--ui-ctc-d) + 160ms); }
.ui-ctc__meta { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ui-ctc__avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  object-fit: cover;
  overflow: hidden;
}
img.ui-ctc__avatar { box-shadow: 0 0 0 0.5px var(--ui-ctc-avatar-ring); }
.ui-ctc__avatar svg { width: 100%; height: 100%; }
.ui-ctc__avatar--initials { background: var(--ui-ctc-fill); font-size: 9px; font-weight: 500; line-height: 1; color: var(--ui-ctc-text); }
.ui-ctc__name { min-width: 0; overflow: hidden; font-size: 13px; font-weight: 500; line-height: 20px; white-space: nowrap; text-overflow: ellipsis; color: var(--ui-ctc-strong); }
.ui-ctc__time { flex: none; margin-left: auto; font-size: 12px; line-height: 16px; white-space: nowrap; color: var(--ui-ctc-faint); font-variant-numeric: tabular-nums; }
/* Text and status line up with the name, not the avatar */
.ui-ctc__text { margin: 4px 0 0 28px; font-size: 13px; line-height: 20px; overflow-wrap: anywhere; white-space: pre-line; text-align: start; color: var(--ui-ctc-ink); }
/* "/edit": a small gray tag */
.ui-ctc__command {
  display: inline-block;
  margin-right: 1px;
  padding: 0 5px;
  border-radius: var(--sb-radius-sm, 5px);
  background: var(--sb-subtle, var(--ui-ctc-fill));
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  color: var(--ui-ctc-text);
}

/* Status: a ghost row – a green check, the line, and a chevron to fold the details open */
.ui-ctc__status { margin: 4px 0 0 22px; }
.ui-ctc__status-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  height: 28px;
  padding: 0 4px 0 6px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  color: var(--ui-ctc-ink);
  transition: background-color 160ms ease;
}
.ui-ctc__status-btn:hover:not(:disabled) { background: var(--ui-ctc-wash); }
.ui-ctc__status-btn:disabled { cursor: default; }
.ui-ctc__status-text { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-ctc__check { width: 16px; height: 16px; fill: var(--ui-ctc-ok); }
.ui-ctc__chevron { display: grid; flex: none; color: var(--ui-ctc-icon); transition: transform 260ms var(--ui-ctc-ease), color 160ms ease; }
.ui-ctc__status-btn:hover .ui-ctc__chevron { color: var(--ui-ctc-ink); }
.ui-ctc__status-btn[aria-expanded="true"] .ui-ctc__chevron { transform: rotate(180deg); }
.ui-ctc__details {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 320ms var(--ui-ctc-ease);
}
.ui-ctc__details[data-open] { grid-template-rows: 1fr; }
.ui-ctc__details ul {
  min-height: 0;
  overflow: hidden;
  margin: 0;
  padding: 0 0 0 28px;
  list-style: none;
}
.ui-ctc__details li {
  position: relative;
  margin-top: 4px;
  font-size: 13px;
  line-height: 20px;
  overflow-wrap: anywhere;
  text-align: start;
  color: var(--ui-ctc-text);
  /* Closing: lines fade out quickly while the box folds */
  opacity: 0;
  transform: translateY(-4px);
  transition: opacity 160ms ease, transform 220ms var(--ui-ctc-ease);
}
/* Opening: lines come in one after another */
.ui-ctc__details[data-open] li {
  opacity: 1;
  transform: none;
  transition-duration: 320ms, 420ms;
  transition-delay: calc(60ms + var(--i, 0) * 60ms);
}
/* Thin tree lines: each line gets its own corner – down on the axis of the check icon, then a rounded turn right */
.ui-ctc__details li:first-child { margin-top: 2px; }
.ui-ctc__details li::before {
  content: "";
  position: absolute;
  left: -14.5px;
  top: -3px;
  width: 9px;
  height: 13.5px;
  border-left: 1px solid var(--ui-ctc-tree);
  border-bottom: 1px solid var(--ui-ctc-tree);
  border-bottom-left-radius: 5px;
}
/* The first branch starts with a small gap under the check icon */
.ui-ctc__details li:first-child::before { top: -6px; height: 16.5px; }

/* "Thinking…": a lighter band sweeps across the gray text */
.ui-ctc__thinking { position: relative; display: inline-block; color: var(--ui-ctc-muted); }
.ui-ctc__thinking::after {
  content: attr(data-text);
  content: attr(data-text) / "";
  position: absolute;
  inset: 0;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(90deg, transparent 38%, var(--ui-ctc-shine) 50%, transparent 62%) 100% 0 / 300% 100% no-repeat;
  -webkit-background-clip: text;
  background-clip: text;
  animation: ui-ctc-sweep 1.4s linear infinite;
  pointer-events: none;
}

/* ---------- Reply row: lies right in the card ---------- */
.ui-ctc__composer {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 4px 10px 10px 16px;
}
.ui-ctc__input {
  flex: 1;
  min-width: 0;
  height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-ctc-strong);
  caret-color: var(--ui-ctc-accent);
}
.ui-ctc__input::placeholder { color: var(--ui-ctc-faint); opacity: 1; }
/* Send: the dark chip – a quiet gray tile until there is something to send */
.ui-ctc__send {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  background: var(--ui-ctc-solid);
  color: var(--ui-ctc-on-solid);
  transition: background-color 180ms ease, color 180ms ease, transform 160ms var(--ui-ctc-ease);
}
.ui-ctc__send:disabled { background: var(--ui-ctc-fill); color: var(--ui-ctc-faint); cursor: default; }
.ui-ctc__send:not(:disabled):active { transform: scale(0.94); }
.ui-ctc__send svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }

@keyframes ui-ctc-in { from { opacity: 0; transform: translateY(4px); } }
@keyframes ui-ctc-sweep { from { background-position: 100% 0; } to { background-position: 0% 0; } }

/* Height changes glide instead of jumping */
.ui-ctc__morph { flex: none; overflow: hidden; }
.ui-ctc__morph[data-smooth] { transition: height 380ms var(--ui-ctc-ease); }

/* Narrow containers: a little less padding */
@container (max-width: 340px) {
  .ui-ctc__head { padding-left: 12px; }
  .ui-ctc__scroll { padding-left: 12px; padding-right: 12px; }
  .ui-ctc__composer { padding-left: 12px; }
}
/* Touch screens: taller hit targets */
@media (pointer: coarse) {
  .ui-ctc__icon-btn, .ui-ctc__send { width: 34px; height: 34px; }
  .ui-ctc__status-btn { height: 34px; }
  .ui-ctc__input { height: 34px; }
  .ui-ctc__details li:first-child::before { top: -9px; height: 19.5px; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-ctc__msg > *, .ui-ctc__thinking::after { animation: none; }
  .ui-ctc__details, .ui-ctc__details li, .ui-ctc__chevron, .ui-ctc__morph[data-smooth] { transition: none; }
}

/* Text fields: no focus box while typing – also against global :focus-visible rules of the host page */
.ui-ctc input:not([type="checkbox"]):not([type="radio"]):focus-visible,
.ui-ctc textarea:focus-visible,
.ui-ctc [contenteditable]:focus-visible { outline: none; }

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-ctc {
  --ui-ctc-card: var(--sb-surface, #1e1e20);
  --ui-ctc-strong: var(--sb-main, #ffffff);
  --ui-ctc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-ctc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-ctc-muted: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-ctc-faint: var(--sb-placeholder, rgba(254, 254, 254, 0.3));
  --ui-ctc-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-ctc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-ctc-tree: rgba(255, 255, 255, 0.14);
  --ui-ctc-fill: rgba(255, 255, 255, 0.08);
  --ui-ctc-wash: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-ctc-solid: var(--sb-primary, rgba(255, 255, 255, 0.92));
  --ui-ctc-on-solid: var(--sb-on-primary, #18181a);
  --ui-ctc-accent: var(--sb-blue, #50b2fd);
  --ui-ctc-ok: var(--sb-green, #61ca89);
  --ui-ctc-shine: #ffffff;
  --ui-ctc-avatar-ring: rgba(255, 255, 255, 0.1);
  --ui-ctc-shadow: var(--sb-shadow-card, 0 0 0 0.5px var(--sb-border, rgba(255, 255, 255, 0.1)), 0 1px 2px 0 rgba(0, 0, 0, 0.4));
  --ui-ctc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
}</style>
