<!--
  Tool Call Group – folds several Tool Call Cards into one quiet line: "Used 3 tools · 2.4s", with the
  tool icons stacked on small white tiles. Click it open to see the cards. The cards inside register
  with the group, so it reads their icon, status and duration. Styled by tool-call-card.svelte's style block.
-->
<script lang="ts" module>
  import type { Snippet } from "svelte";

  export type ToolCallGroupProps = {
    /** ToolCallCard components – the group reads their icon, status and duration */
    children: Snippet;
    /** Label once all calls are done – defaults to "Used 3 tools" */
    label?: string;
    /** Label while any call is running */
    runningLabel?: string;
    /** Total duration in ms – otherwise the sum of the cards' durations, or the time measured while running */
    duration?: number;
    defaultOpen?: boolean;
    /** Expanded state – makes it controlled; use bind:open for two-way binding */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    class?: string;
  };
</script>

<script lang="ts">
  import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/svelte/collapsible";
  import { setContext, untrack } from "svelte";
  import {
    chevron,
    formatMs,
    GROUP,
    stopwatch,
    wrench,
    type ToolCallEntry,
    type ToolCallGroupContext,
  } from "./tool-call-card.svelte";

  let {
    children,
    label,
    runningLabel = "Using tools…",
    duration,
    defaultOpen = false,
    open = $bindable(),
    onOpenChange,
    class: className,
  }: ToolCallGroupProps = $props();

  const id = $props.id();
  let own = $state(untrack(() => defaultOpen));
  const current = $derived(open ?? own);

  // The cards register here as they mount, so the header can summarise them
  let entries = $state.raw<ToolCallEntry[]>([]);
  setContext<ToolCallGroupContext>(GROUP, {
    add: (entry) => {
      untrack(() => (entries = [...entries, entry]));
      return () => untrack(() => (entries = entries.filter((e) => e !== entry)));
    },
  });
  // In document order, also when a card is added between others
  const live = $derived(
    [...entries]
      .sort((a, b) =>
        a.el && b.el ? (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1) : 0,
      )
      .map(({ status, icon, startedAt, duration }) => ({ status, icon, startedAt, duration })),
  );
  // The header reads the cards once an update has settled (still before the paint): a card that turns done
  // in the same update that adds the next one never shows as "nothing running", which would restart the
  // timer and replay the title's entrance
  let calls = $state.raw<typeof live>([]);
  $effect(() => {
    calls = live;
  });
  const running = $derived(calls.some((c) => c.status === "running"));
  const failed = $derived(calls.filter((c) => c.status === "error").length);

  // Time spent with tools running, added up across stretches (e.g. a pause before a retry)
  // Counts from the earliest running card that knows when it started, so the group never shows less than its cards
  const since = $derived(
    calls.reduce<number | undefined>(
      (min, c) =>
        c.status === "running" && c.startedAt != null && (min == null || c.startedAt < min) ? c.startedAt : min,
      undefined,
    ),
  );
  const measured = stopwatch(
    () => running,
    () => since,
    true,
  );
  const sum = $derived(
    calls.length && calls.every((c) => c.duration != null) ? calls.reduce((t, c) => t + (c.duration ?? 0), 0) : null,
  );
  const ms = $derived(running ? measured.ms : (duration ?? sum ?? measured.ms));

  /** UI SDK's props for a part without its data-* attributes, which Stylebase doesn't use */
  const bare = <T extends object>(props: T): T => {
    const out: Record<PropertyKey, unknown> = {};
    for (const key of Reflect.ownKeys(props))
      if (typeof key !== "string" || !key.startsWith("data-")) out[key] = (props as Record<PropertyKey, unknown>)[key];
    return out as T;
  };
  const toggle = (next: boolean) => {
    if (open === undefined) own = next;
    else open = next;
    onOpenChange?.(next);
  };
  const count = $derived(`Used ${calls.length.toLocaleString("en-US")} ${calls.length === 1 ? "tool" : "tools"}`);
  const title = $derived(running ? runningLabel : (label ?? count));
  const icons = $derived(calls.slice(-3));
</script>

<!-- Written without whitespace between tags, so no stray text nodes end up in the parts – the DOM matches React's -->
<!-- UI SDK's collapsible folds the list -->
<Collapsible bind:open={() => current, () => {}} onOpenChange={toggle}
  >{#snippet render({ props: rootPart })}<div
    {...bare(rootPart)}
    class={["ui-tclc-group", className]}
    data-running={running || undefined}
    data-open={current || undefined}
  ><span class="ui-tclc-sr" role="status" aria-live="polite"
    >{running ? runningLabel : `${count}${failed ? `, ${failed} failed` : ""}`}</span
  ><CollapsibleTrigger
    >{#snippet render({ props: part })}<button {...bare(part)} type="button" class="ui-tclc-group__head" aria-controls="{id}-list"
    ><span class="ui-tclc-group__stack" aria-hidden="true"
      >{#each icons as c, i (calls.length - icons.length + i)}<span class="ui-tclc__icon"
          >{#if c.icon}{@render c.icon()}{:else}{@render wrench()}{/if}</span
        >{/each}</span
    >{#key running}<span class="ui-tclc-group__title"
        ><span
          class={running ? "ui-tclc-group__label ui-tclc__shine" : "ui-tclc-group__label"}
          data-text={title}>{title}</span
        ><!-- One text node per part, as React renders them -->{#if !running && failed > 0}<span
            class="ui-tclc-group__failed">{#each ["· ", failed, " failed"] as part, i (i)}{part}{/each}</span
          >{/if}{#if ms != null}<span class="ui-tclc-group__time"
            >{#each ["· ", formatMs(ms, running)] as part, i (i)}{part}{/each}</span
          >{/if}</span
      >{/key}{@render chevron()}</button
  >{/snippet}</CollapsibleTrigger
  ><CollapsiblePanel keepMounted
    >{#snippet render({ props: part })}<div {...bare(part)} hidden={undefined} class="ui-tclc__body" id="{id}-list" inert={!current}
    ><div class="ui-tclc__clip"><div class="ui-tclc-group__list">{@render children()}</div></div></div
  >{/snippet}</CollapsiblePanel
  ></div
>{/snippet}</Collapsible>
