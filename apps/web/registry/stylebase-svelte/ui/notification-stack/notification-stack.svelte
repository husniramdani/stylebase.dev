<!--
  Notification Stack (clean style) – notices stacked behind each other, in a self-contained Svelte 5 component.
  One white card per notice with hairline shadows instead of borders, Inter at 13/15px, quiet line art.
  Only the front card can be read; the others peek out below it. Dismissing the front card slides it away and
  the next one moves up – one notice at a time.
  The styles live in the style block below, so no extra files are needed.
-->
<script lang="ts" module>
  import type { Attachment } from "svelte/attachments";

  export type NoticePattern = "orbit" | "grid" | "rays";

  export type Notice = {
    id: string;
    /** Small label in the pill, e.g. "Notice" */
    badge?: string;
    title: string;
    text: string;
    action?: {
      label: string;
      href?: string;
      onClick?: () => void;
      external?: boolean;
    };
    /** Line art in the top-right corner */
    pattern?: NoticePattern;
  };

  export type NotificationStackProps = {
    notices: Notice[];
    /** Called after a notice was dismissed */
    onDismiss?: (notice: Notice) => void;
    class?: string;
  };

  const PEEK = 12; // how far each card behind peeks out below the one in front, in px
</script>

<script lang="ts">
  let { notices, onDismiss, class: className }: NotificationStackProps = $props();

  // New notices from the parent join the stack; dismissed ones stay gone. A dismiss writes `items` directly,
  // until the parent passes a new list
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- read when the notices change, not state itself
  const removed = new Set<string>();
  let items = $derived(notices.filter((n) => !removed.has(n.id)));
  let leaving = $state.raw(new Set<string>());
  let heights = $state.raw<Record<string, number>>({});
  // Title ids carry the stack's own id, so two stacks with the same notices on one page don't share them
  const uid = $props.id();
  // The rendered cards by id, kept up to date by their attachments
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a lookup the measuring reads, not state
  const refs = new Map<string, HTMLElement>();
  const ref =
    (id: string): Attachment<HTMLElement> =>
    (el) => {
      refs.set(id, el);
      return () => refs.delete(id);
    };

  const visible = $derived(items.filter((n) => !leaving.has(n.id)));
  const behind = $derived(Math.min(visible.length - 1, 2));

  // The front card's height sets the height of the stack – runs once the cards' attachments have registered them,
  // before paint, and again whenever the list changes
  $effect(() => {
    // A dismiss that starts renders the next card in line (the fifth), which is measured right away
    void items;
    void leaving;
    const measure = () => {
      const next: Record<string, number> = {};
      // The full height of the text, also for a card behind that is cut to the front card's height. Not scrollHeight:
      // that counts the 160px corner art, which would make every card at least 160 tall
      refs.forEach((el, id) => (next[id] = (el.querySelector<HTMLElement>(".ui-nsc__body")?.offsetHeight ?? 0) + el.offsetHeight - el.clientHeight));
      heights = next;
    };
    measure();
    const ro = new ResizeObserver(measure);
    refs.forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  });

  const dismiss = (notice: Notice) => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a fresh copy that replaces the raw state
    leaving = new Set(leaving).add(notice.id);
    onDismiss?.(notice);
    window.setTimeout(() => {
      removed.add(notice.id);
      items = items.filter((n) => n.id !== notice.id);
      // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a fresh copy that replaces the raw state
      const next = new Set(leaving);
      next.delete(notice.id);
      leaving = next;
    }, 320);
  };

  const front = $derived(visible[0] ? (heights[visible[0].id] ?? 0) : 0);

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
</script>

<!-- Quiet line art for the top-right corner – fades out towards the text -->
{#snippet pattern(kind: NoticePattern)}<svg class="ui-nsc__pattern" viewBox="0 0 220 160" fill="none" aria-hidden="true"
    >{#if kind === "orbit"}<circle cx="190" cy="10" r="46" /><circle cx="190" cy="10" r="86" /><circle
        cx="190"
        cy="10"
        r="128"
      /><path d="M60 160 220 0M0 58h220M150 0v160" /><circle
        cx="150"
        cy="58"
        r="3.5"
        class="ui-nsc__dot"
      />{/if}{#if kind === "grid"}{#each [30, 60, 90, 120, 150, 180, 210] as x (x)}<path
          d={`M${x} 0v160`}
        />{/each}{#each [20, 50, 80, 110, 140] as y (y)}<path d={`M0 ${y}h220`} />{/each}<rect
        x="150"
        y="50"
        width="30"
        height="30"
        class="ui-nsc__fill"
      /><circle cx="180" cy="50" r="3.5" class="ui-nsc__dot" />{/if}{#if kind === "rays"}{#each [0, 1, 2, 3, 4, 5, 6, 7] as i (i)}<path
          d={`M210 6 L${210 - Math.cos((i * Math.PI) / 16) * 230} ${6 + Math.sin((i * Math.PI) / 16) * 230}`}
        />{/each}<path d="M120 6a90 90 0 0 0 90 90" /><circle
        cx="146"
        cy="70"
        r="3.5"
        class="ui-nsc__dot"
      />{/if}</svg
  >{/snippet}

{#snippet closeIcon()}<svg
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.1"
    stroke-linecap="round"
    aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8" /></svg
  >{/snippet}

{#snippet arrowIcon()}<svg
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.1"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"><path d="M5 11 11 5M6 5h5v5" /></svg
  >{/snippet}

<!--
  Written without whitespace between tags, so no stray text nodes end up in the parts – the DOM matches React's.
  Only the cards that can show are rendered – a long list stays light. Cards behind are lined up on the front card's
  bottom edge, a little lower and smaller each; a card behind that is taller than the front one is cut to its height,
  so it never peeks out above. Dismissing the front card hands the focus to the close button of the card that moves up.
-->
<section
  class={["ui-nsc", className]}
  onfocusout={(e) =>
    keepFocus(e, (top) => top?.closest(".ui-nsc")?.querySelector<HTMLElement>('.ui-nsc__card[data-depth="0"] .ui-nsc__close'))}
  aria-label="Notifications"
  style:height={`${visible.length ? front + behind * PEEK : 0}px`}
  >{#each items as notice (notice.id)}{@const i = visible.findIndex((n) => n.id === notice.id)}{@const gone =
      i === -1}{@const depth = Math.max(0, i)}{#if gone || depth <= 3}{@const isBehind =
        !gone && depth > 0}{@const y =
        gone || depth === 0
          ? 0
          : front - Math.min(heights[notice.id] ?? front, front) + Math.min(depth, 2) * PEEK}{@const scale = gone
        ? 1
        : 1 - Math.min(depth, 2) * 0.05}<article
        {@attach ref(notice.id)}
        class="ui-nsc__card"
        data-depth={gone ? undefined : depth}
        data-leaving={gone || undefined}
        aria-labelledby={`${uid}-${notice.id}-title`}
        aria-hidden={isBehind || undefined}
        inert={isBehind || gone}
        style:z-index={gone ? 10 : 10 - depth}
        style:transform={gone ? undefined : `translateY(${y}px) scale(${scale})`}
        style:opacity={depth > 2 ? 0 : undefined}
        style:max-height={isBehind && front ? `${front}px` : undefined}
        >{@render pattern(notice.pattern ?? "orbit")}<div class="ui-nsc__body"
          ><div class="ui-nsc__top"
            >{#if notice.badge}<span class="ui-nsc__badge" dir="auto" title={notice.badge}>{notice.badge}</span
              >{:else}<span></span>{/if}<button
              type="button"
              class="ui-nsc__close"
              aria-label={`Dismiss ${notice.title}`}
              onclick={(e) => {
                e.stopPropagation();
                dismiss(notice);
              }}>{@render closeIcon()}</button
            ></div
          ><h3 id={`${uid}-${notice.id}-title`} class="ui-nsc__title" dir="auto">{notice.title}</h3
          ><p class="ui-nsc__text" dir="auto">{notice.text}</p
          >{#if notice.action}{#if notice.action.href}<a
                class="ui-nsc__btn"
                dir="auto"
                href={notice.action.href}
                onclick={notice.action.onClick}
                target={notice.action.external ? "_blank" : undefined}
                rel={notice.action.external ? "noreferrer" : undefined}
                >{notice.action.label}{#if notice.action.external}{@render arrowIcon()}{/if}</a
              >{:else}<button type="button" class="ui-nsc__btn" dir="auto" onclick={notice.action.onClick}
                >{notice.action.label}</button
              >{/if}{/if}</div
        ></article
      >{/if}{/each}</section
>

<style>:global {
/* Colors and motion as variables – override them on .ui-nsc */
.ui-nsc {
  --ui-nsc-card: var(--sb-surface, #fefefe);
  --ui-nsc-strong: var(--sb-main, #000000);
  --ui-nsc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-nsc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-nsc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-nsc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-nsc-wash: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-nsc-fill: var(--sb-subtle, rgba(0, 0, 0, 0.06));
  --ui-nsc-art: rgba(0, 0, 0, 0.07);
  --ui-nsc-accent: rgba(0, 96, 226, 0.765);
  --ui-nsc-accent-bg: rgba(0, 96, 226, 0.05);
  --ui-nsc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  --ui-nsc-shadow: 0 0 0 0.5px var(--sb-border, rgba(0, 0, 0, 0.06)), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-nsc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(0, 0, 0, 0.1)), 0 1px 1px -1px rgba(0, 0, 0, 0.12), 0 1px 3px 0 rgba(0, 0, 0, 0.07);
  --ui-nsc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  position: relative;
  box-sizing: border-box;
  container-type: inline-size;
  width: 100%;
  max-width: 380px;
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
  color: var(--ui-nsc-ink);
  text-align: left;
  -webkit-font-smoothing: antialiased;
  transition: height 460ms var(--ui-nsc-ease);
}
.ui-nsc *, .ui-nsc *::before, .ui-nsc *::after { box-sizing: border-box; }
:where(.ui-nsc) button { margin: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
:where(.ui-nsc) svg { flex: none; }
.ui-nsc button:focus-visible,
.ui-nsc a:focus-visible { outline: 2px solid var(--ui-nsc-focus); outline-offset: 2px; }

/* One white card per notice – the edge is a shadow, not a border */
.ui-nsc__card {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  overflow: hidden;
  border-radius: var(--sb-radius-lg, 10px);
  background: var(--ui-nsc-card);
  box-shadow: var(--sb-shadow-card, var(--ui-nsc-shadow));
  transform-origin: 50% 100%;
  transition:
    transform 460ms var(--ui-nsc-ease),
    opacity 300ms ease,
    box-shadow 300ms ease;
}
/* Cards behind show only their edge */
.ui-nsc__card > * { transition: opacity 260ms ease; }
.ui-nsc__card:not([data-depth="0"]) > * { opacity: 0; }
.ui-nsc__card[data-leaving] {
  opacity: 0;
  transform: translateX(40px) scale(0.98) !important;
  transition: transform 320ms var(--ui-nsc-ease), opacity 240ms ease;
}

/* Quiet hairline art in the top-right corner, with one blue mark */
.ui-nsc__pattern {
  position: absolute;
  top: 0;
  right: 0;
  width: 220px;
  height: 160px;
  stroke: var(--ui-nsc-art);
  stroke-width: 0.75;
  pointer-events: none;
  -webkit-mask-image: radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%);
  mask-image: radial-gradient(120% 110% at 100% 0%, #000 20%, transparent 70%);
}
.ui-nsc__dot { fill: var(--ui-nsc-accent); stroke: none; }
.ui-nsc__fill { fill: var(--ui-nsc-accent-bg); }

.ui-nsc__body {
  position: relative;
  padding: 12px 12px 16px 16px;
}
.ui-nsc__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
  margin-bottom: 8px;
}
/* Tiny label: tinted fill, 10px uppercase */
.ui-nsc__badge {
  padding: 2px 6px;
  border-radius: var(--sb-radius-sm, 5px);
  background: var(--ui-nsc-fill);
  font-size: 10px;
  font-weight: 500;
  line-height: 16px;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: var(--ui-nsc-text);
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* Ghost icon button */
.ui-nsc__close {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  transition: background-color 140ms ease, color 140ms ease;
}
:where(.ui-nsc) .ui-nsc__close { color: var(--ui-nsc-icon); }
.ui-nsc__close:hover { background: var(--ui-nsc-wash); color: var(--ui-nsc-ink); }
.ui-nsc__title {
  margin: 0;
  padding-right: 4px;
  font-size: 15px;
  font-weight: 500;
  line-height: 24px;
  color: var(--ui-nsc-strong);
  text-align: start;
  overflow-wrap: anywhere;
}
.ui-nsc__text {
  margin: 2px 0 0;
  padding-right: 4px;
  max-width: 38ch;
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-nsc-text);
  text-align: start;
  overflow-wrap: anywhere;
  white-space: pre-line;
}
/* Secondary button: white with the card's hairline shadow */
.ui-nsc__btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  /* Grows with a long label instead of leaving the card */
  min-height: 28px;
  max-width: 100%;
  margin-top: 12px;
  padding: 4px 10px;
  border-radius: calc(var(--sb-radius, 7px) - 1px);
  text-align: start;
  overflow-wrap: anywhere;
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  text-decoration: none;
  transition: background-color 140ms ease, box-shadow 140ms ease, transform 160ms var(--ui-nsc-ease);
}
:where(.ui-nsc) .ui-nsc__btn { background: var(--ui-nsc-card); box-shadow: var(--ui-nsc-shadow); color: var(--ui-nsc-strong); }
.ui-nsc__btn:has(svg) { padding: 4px 8px 4px 10px; }
.ui-nsc__btn:hover { box-shadow: var(--ui-nsc-shadow-hover); }
.ui-nsc__btn:active { transform: scale(0.97); }
.ui-nsc__btn svg { color: var(--ui-nsc-icon); }

/* Narrow stacks (phones) */
@container (max-width: 340px) {
  .ui-nsc__body { padding: 10px 10px 14px 14px; }
  .ui-nsc__text { max-width: none; }
}
/* Touch screens: bigger tap targets */
@media (pointer: coarse) {
  .ui-nsc__close { width: 36px; height: 36px; margin: -4px -4px -4px 0; }
  .ui-nsc__btn { min-height: 36px; padding: 8px 14px; }
  .ui-nsc__btn:has(svg) { padding: 8px 12px 8px 14px; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-nsc, .ui-nsc__card, .ui-nsc__card > * { transition: none; }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-nsc {
  --ui-nsc-card: var(--sb-surface, #1e1e20);
  --ui-nsc-strong: var(--sb-main, #ffffff);
  --ui-nsc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-nsc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-nsc-icon: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-nsc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-nsc-wash: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-nsc-fill: var(--sb-subtle, rgba(255, 255, 255, 0.08));
  --ui-nsc-art: rgba(255, 255, 255, 0.07);
  --ui-nsc-accent: var(--sb-blue, #50b2fd);
  --ui-nsc-accent-bg: rgba(77, 141, 255, 0.1);
  --ui-nsc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
  --ui-nsc-shadow: 0 0 0 0.5px var(--sb-border, rgba(255, 255, 255, 0.1)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-nsc-shadow-hover: 0 0 0 0.5px var(--sb-border-strong, rgba(255, 255, 255, 0.16)), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
}
:where(.dark, [data-theme="dark"]) .ui-nsc .ui-nsc__btn { background: rgba(255, 255, 255, 0.04); }
}</style>
