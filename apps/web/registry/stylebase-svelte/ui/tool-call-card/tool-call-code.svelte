<!--
  One code block of a Tool Call Card: "Arguments" or "Result", with a copy button, highlighted JSON
  and a cap with a fade and "Show all" for long blocks. Used by tool-call-card.svelte; styled by its style block.
-->
<script lang="ts">
  import { copyText, highlight, toText } from "./tool-call-card.svelte";

  let { label, value, cap }: { label: string; value: unknown; cap: number } = $props();

  const OPEN_MAX = 640;

  const view = $derived(toText(value));
  const text = $derived(view.text);
  let pre: HTMLPreElement | null = $state(null);
  let full = $state(false);
  let height = $state(0);

  // Natural height of the block – decides whether it needs the cap and how far "Show all" opens
  $effect(() => {
    void text;
    const el = pre;
    const inner = el?.firstElementChild;
    if (!el || !inner) return;
    const measure = () => (height = el.scrollHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(inner);
    return () => ro.disconnect();
  });

  const capped = $derived(height > cap + 24);

  // The copy button turns into a check for 1.4s
  let copied = $state(false);
  $effect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => (copied = false), 1400);
    return () => window.clearTimeout(t);
  });
  const copyLabel = $derived(copied ? "Copied" : `Copy ${label.toLowerCase()}`);
</script>

<!-- Written without whitespace between tags – inside <pre> every space shows -->
<div class="ui-tclc__section"
  ><div class="ui-tclc__section-head"
    ><span class="ui-tclc__label">{label}</span><button
      type="button"
      class="ui-tclc__copy"
      data-copied={copied || undefined}
      aria-label={copyLabel}
      title={copyLabel}
      onclick={() => copyText(text).then((ok) => ok && (copied = true))}
      ><svg class="ui-tclc__copy-icon" viewBox="0 0 16 16" aria-hidden="true"
        ><rect x="5.5" y="5.5" width="8.5" height="8.5" rx="2" /><path
          d="M10.5 3.75v-.25A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h.25"
        /></svg
      ><svg class="ui-tclc__copy-done" viewBox="0 0 16 16" aria-hidden="true"
        ><path d="M3.5 8.4 6.6 11.3 12.5 4.9" pathLength="1" /></svg
      ></button
    ></div
  ><!-- Open, a very long block stops at a few screens and scrolls inside – no 200,000px card --><pre
    bind:this={pre}
    class="ui-tclc__code"
    data-capped={(capped && !full) || undefined}
    data-scroll={(capped && full && height > OPEN_MAX) || undefined}
    style:max-height={capped ? `${full ? Math.min(height, OPEN_MAX) : cap}px` : undefined}><code
      >{#if view.json}{#each highlight(text) as token, i (i)}{#if token.kind}<span class="ui-tclc__t-{token.kind}"
              >{token.text}</span
            >{:else}{token.text}{/if}{/each}{:else}{text}{/if}</code
    ></pre
  >{#if capped}<button type="button" class="ui-tclc__more" aria-expanded={full} onclick={() => (full = !full)}
      >{full ? "Show less" : "Show all"}</button
    >{/if}</div
>
