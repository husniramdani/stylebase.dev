<!--
  Progress Tracker – a checklist with a progress bar, a self-contained Svelte 5 component.
  The styles live in the <style> block below, so no extra files are needed.
  Clean style: one white card with hairline shadows, quiet gray type, a thin blue bar
  and blue checks.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  export type ProgressStep = {
    id: string;
    label: string;
    done?: boolean;
    /** Small icon on the right, e.g. the app the step belongs to */
    icon?: Snippet;
  };

  export type ProgressTrackerProps = {
    title?: string;
    steps: ProgressStep[];
    /** Ticks the open steps one after another, then starts over – stops as soon as someone interacts */
    autoPlay?: boolean;
    /** Pause between two automatic steps, in ms */
    interval?: number;
    onChange?: (steps: ProgressStep[]) => void;
    class?: string;
  };

  // 1284 → "1,284"
  const num = new Intl.NumberFormat("en");
</script>

<script lang="ts">
  import { checkbox } from "@ui-sdk/core/checkbox";
  import { createParts } from "@ui-sdk/svelte/primitive";
  import { Progress } from "@ui-sdk/svelte/progress";
  import { untrack } from "svelte";

  /** UI SDK's checkbox as one button, without the hidden form input its Checkbox adds */
  const Check = createParts(checkbox, { root: "button", indicator: "span" }).Root;

  let {
    title = "Getting started",
    steps: initial,
    autoPlay = false,
    interval = 2200,
    onChange,
    class: className,
  }: ProgressTrackerProps = $props();

  let done = $state.raw(untrack(() => new Set(initial.filter((s) => s.done).map((s) => s.id))));
  let playing = $state(untrack(() => autoPlay));

  // Steps added later bring their own done state; steps that go away no longer count
  const seen = untrack(() => new Set(initial.map((s) => s.id)));
  const ids = $derived(initial.map((s) => s.id).join("|"));
  $effect(() => {
    void ids;
    untrack(() => {
      const fresh = initial.filter((s) => !seen.has(s.id));
      fresh.forEach((s) => seen.add(s.id));
      if (fresh.some((s) => s.done)) done = new Set([...done, ...fresh.filter((s) => s.done).map((s) => s.id)]);
    });
  });

  const total = $derived(initial.length);
  const count = $derived(initial.filter((s) => done.has(s.id)).length);
  const progress = $derived(total ? count / total : 0);

  const toggle = (id: string) => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a fresh copy that replaces the raw state
    const next = new Set(done);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    done = next;
    onChange?.(initial.map((s) => ({ ...s, done: next.has(s.id) })));
  };

  // Auto play: tick the next open step; when all are done, start over
  $effect(() => {
    if (!playing) return;
    const current = done;
    const t = untrack(() => {
      const open = initial.find((s) => !current.has(s.id));
      return window.setTimeout(
        () => {
          if (open) toggle(open.id);
          else done = new Set(initial.filter((s) => s.done).map((s) => s.id));
        },
        open ? interval : interval * 2,
      );
    });
    return () => clearTimeout(t);
  });
</script>

<!-- Written without whitespace between tags, so no stray text nodes end up in the parts – the DOM matches React's -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class={["ui-progressc", className].filter(Boolean).join(" ")}
  data-complete={count === total || undefined}
  onpointerdown={() => (playing = false)}
  onkeydown={() => (playing = false)}
  ><div class="ui-progressc__head"
    ><h3 class="ui-progressc__title" dir="auto" {title}>{title}</h3
    ><!-- The digit, "/" and the total are three text nodes, as React renders them --><span
      class="ui-progressc__count"
      aria-hidden="true"
      >{#key count}<span class="ui-progressc__digit">{num.format(count)}</span>{/key}{#each ["/", num.format(total)] as part, i (i)}{part}{/each}</span
    ></div
  ><Progress
    value={count}
    min={0}
    max={total}
    getValueLabel={() => `${num.format(count)} of ${num.format(total)} done`}
    >{#snippet render({ props: bar })}<div {...bar} class="ui-progressc__bar" aria-label={title}
        ><span class="ui-progressc__fill" style:transform={`scaleX(${progress})`}
          ><!-- A new key replays the shine each time progress grows -->{#key count}<span
              class="ui-progressc__shine"
            ></span>{/key}</span
        ></div
      >{/snippet}</Progress
  ><ul class="ui-progressc__list"
    >{#each initial as step, index (step.id)}{@const checked = done.has(step.id)}<li
        style:animation-delay={`${180 + Math.min(index, 12) * 90}ms`}
        ><!-- Enter ticks the step too, as Space does, instead of UI SDK's submitting a form around it --><Check
          {checked}
          onCheckedChange={() => toggle(step.id)}
          onkeydown={(e: KeyboardEvent) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            toggle(step.id);
          }}
          >{#snippet render({ props: box })}<button {...box} class="ui-progressc__step"
            ><span class="ui-progressc__check" aria-hidden="true"
            ><svg viewBox="0 0 24 24"><path d="M6.5 12.5l3.5 3.5 7.5-8" pathLength="1" /></svg></span
          ><span class="ui-progressc__label" title={step.label || undefined}
            ><!-- An empty label keeps the row's height --><span dir="auto">{step.label || "\u00a0"}</span></span
          >{#if step.icon}<span class="ui-progressc__icon" aria-hidden="true">{@render step.icon()}</span>{/if}</button
            >{/snippet}</Check
        ></li
      >{/each}</ul
  ></div
>

<style>:global {
/* Colors and motion as variables – override them on .ui-progressc (see Theming in the docs) */
.ui-progressc {
  --ui-pgc-card: var(--sb-surface, #fefefe);
  --ui-pgc-strong: var(--sb-main, #000000);
  --ui-pgc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-pgc-muted: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-pgc-faint: var(--sb-placeholder, rgba(0, 0, 0, 0.27));
  --ui-pgc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-pgc-ring: var(--sb-border-strong, rgba(0, 0, 0, 0.2));
  --ui-pgc-track: rgba(0, 0, 0, 0.06);
  --ui-pgc-hover: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-pgc-accent: rgba(0, 96, 226, 0.765);
  --ui-pgc-on-accent: #ffffff;
  --ui-pgc-shine: rgba(255, 255, 255, 0.82);
  --ui-pgc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  --ui-pgc-shadow: var(--sb-shadow-card, 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05));
  --ui-pgc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));

  container-type: inline-size;
  box-sizing: border-box;
  width: 100%;
  max-width: 340px;
  padding: 14px 6px 6px;
  background: var(--ui-pgc-card);
  border-radius: var(--sb-radius-lg, 10px);
  box-shadow: var(--ui-pgc-shadow);
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
  color: var(--ui-pgc-ink);
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
.ui-progressc *,
.ui-progressc *::before,
.ui-progressc *::after {
  box-sizing: border-box;
}
:where(.ui-progressc) button {
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
  cursor: pointer;
}

/* Header: the title and a quiet counter */
.ui-progressc__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 0 10px;
}
.ui-progressc__title {
  margin: 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ui-pgc-strong);
  font-size: 15px;
  font-weight: 500;
  line-height: 24px;
}
.ui-progressc__count {
  font-size: 12px;
  line-height: 16px;
  color: var(--ui-pgc-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
/* The number rolls in from below whenever it changes */
.ui-progressc__digit {
  display: inline-block;
  color: var(--ui-pgc-ink);
  animation: ui-progressc-roll 560ms var(--ui-pgc-ease);
}

/* A thin blue bar on a gray track */
.ui-progressc__bar {
  position: relative;
  height: 4px;
  margin: 10px 10px 8px;
  border-radius: 2px;
  background: var(--ui-pgc-track);
  overflow: hidden;
}
.ui-progressc__fill {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--ui-pgc-accent);
  transform-origin: 0 50%;
  overflow: hidden;
  transition: transform 1100ms var(--ui-pgc-ease);
}
/* A light band – always lighter than the bar – sweeps across */
.ui-progressc__shine {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 30%, var(--ui-pgc-shine) 50%, transparent 70%) 0 0 / 220% 100%
    no-repeat;
  animation: ui-progressc-shine 1400ms ease-out both;
}

.ui-progressc__list {
  display: grid;
  /* One column that never grows past the card, so long labels shorten instead of pushing rows out */
  grid-template-columns: minmax(0, 1fr);
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}
/* On mount the card settles in, then the rows fade up one after another */
.ui-progressc {
  animation: ui-progressc-in 520ms var(--ui-pgc-ease) both;
}
.ui-progressc__list > li {
  position: relative;
  animation: ui-progressc-row-in 640ms var(--ui-pgc-ease) both;
}

.ui-progressc__step {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 10px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  background: transparent;
  font-size: 13px;
  line-height: 20px;
  text-align: left;
  transition: background-color 90ms ease-out;
}
.ui-progressc__step:hover {
  background: var(--ui-pgc-hover);
}
.ui-progressc__step:focus-visible {
  outline: 2px solid var(--ui-pgc-focus);
  outline-offset: -2px;
}

/* Checkbox: a hairline ring that fills blue and pops, then the tick draws itself */
.ui-progressc__check {
  position: relative;
  flex: none;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: transparent;
  box-shadow: inset 0 0 0 1px var(--ui-pgc-ring);
  transition:
    background-color 220ms var(--ui-pgc-ease),
    box-shadow 220ms var(--ui-pgc-ease);
}
.ui-progressc__check svg {
  width: 12px;
  height: 12px;
  fill: none;
  stroke: var(--ui-pgc-on-accent);
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  transition: stroke-dashoffset 120ms ease-in;
}
.ui-progressc__step[aria-checked="true"] .ui-progressc__check {
  background: var(--ui-pgc-accent);
  box-shadow: inset 0 0 0 1px transparent;
  animation: ui-progressc-pop 560ms var(--ui-pgc-ease);
}
.ui-progressc__step[aria-checked="true"] .ui-progressc__check svg {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 420ms var(--ui-pgc-ease) 160ms;
}

/* Label: grays out while a thin line strikes through it */
.ui-progressc__label {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 300ms ease;
}
.ui-progressc__label > span {
  background: linear-gradient(var(--ui-pgc-faint), var(--ui-pgc-faint)) 0 60% / 0% 1px no-repeat;
  transition: background-size 380ms var(--ui-pgc-ease);
}
.ui-progressc__step[aria-checked="true"] .ui-progressc__label {
  color: var(--ui-pgc-muted);
}
.ui-progressc__step[aria-checked="true"] .ui-progressc__label > span {
  background-size: 100% 1px;
  transition: background-size 620ms var(--ui-pgc-ease) 220ms;
}

.ui-progressc__icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  color: var(--ui-pgc-icon);
  transition: opacity 300ms ease;
}
/* Any icon – an svg or an image of any shape – fits its 16px tile */
.ui-progressc__icon {
  overflow: hidden;
}
.ui-progressc__icon > :is(svg, img) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.ui-progressc__step[aria-checked="true"] .ui-progressc__icon {
  opacity: 0.45;
}

/* Touch screens: taller rows */
@media (pointer: coarse) {
  /* 48px rows, so each step is a full touch target without reaching into the next */
  .ui-progressc__step {
    padding-top: 14px;
    padding-bottom: 14px;
  }
}
/* Narrow cards: a little less inset */
@container (max-width: 300px) {
  .ui-progressc__head { padding: 0 8px; }
  .ui-progressc__bar { margin-left: 8px; margin-right: 8px; }
  .ui-progressc__step { padding-left: 8px; padding-right: 8px; }
}

@keyframes ui-progressc-pop {
  0% { transform: scale(0.9); }
  60% { transform: scale(1.08); }
  100% { transform: scale(1); }
}
@keyframes ui-progressc-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}
@keyframes ui-progressc-row-in {
  from {
    opacity: 0;
    filter: blur(3px);
    transform: translateY(8px);
  }
}
@keyframes ui-progressc-roll {
  from { opacity: 0; transform: translateY(60%); }
  to { opacity: 1; transform: none; }
}
@keyframes ui-progressc-shine {
  from { background-position: 120% 0; opacity: 1; }
  to { background-position: -20% 0; opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .ui-progressc,
  .ui-progressc *,
  .ui-progressc *::before,
  .ui-progressc *::after {
    animation: none !important;
    transition-duration: 1ms !important;
    transition-delay: 0ms !important;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-progressc {
  --ui-pgc-card: var(--sb-surface, #1e1e20);
  --ui-pgc-strong: var(--sb-main, #ffffff);
  --ui-pgc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-pgc-muted: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-pgc-faint: var(--sb-placeholder, rgba(254, 254, 254, 0.3));
  --ui-pgc-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-pgc-ring: var(--sb-border-strong, rgba(255, 255, 255, 0.24));
  --ui-pgc-track: rgba(255, 255, 255, 0.08);
  --ui-pgc-hover: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-pgc-accent: var(--sb-blue, #50b2fd);
  --ui-pgc-on-accent: #ffffff;
  --ui-pgc-shine: #ffffff;
  --ui-pgc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
  --ui-pgc-shadow: var(--sb-shadow-card, 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.4));
}
}</style>
